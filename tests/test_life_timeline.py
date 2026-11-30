import json
import subprocess
import unittest
from datetime import date, timedelta
from pathlib import Path

from app import app


class LifeTimelineTests(unittest.TestCase):
    def build(self, birth_date, as_of):
        try:
            from services.life_timeline import build_life_timeline
        except ModuleNotFoundError:
            self.fail("services.life_timeline.build_life_timeline is not implemented")

        return build_life_timeline(birth_date, as_of)

    def test_builds_all_results_from_one_reference_date(self):
        result = self.build(date(2000, 8, 24), date(2026, 8, 23))

        self.assertEqual(25, result["full_age"])
        self.assertEqual(26, result["korean_year_age"])
        self.assertEqual(9495, result["days_lived"])
        self.assertEqual(date(2026, 8, 24), result["next_birthday"])
        self.assertEqual(1, result["days_until_birthday"])
        self.assertEqual("용", result["zodiac"])
        self.assertEqual("처녀자리", result["constellation"])

    def test_birthday_today_has_zero_days_remaining(self):
        result = self.build(date(2000, 8, 23), date(2026, 8, 23))

        self.assertEqual(26, result["full_age"])
        self.assertEqual(date(2026, 8, 23), result["next_birthday"])
        self.assertEqual(0, result["days_until_birthday"])

    def test_leap_day_age_changes_on_march_first_and_next_birthday_stays_exact(self):
        before = self.build(date(2000, 2, 29), date(2025, 2, 28))
        after = self.build(date(2000, 2, 29), date(2025, 3, 1))

        self.assertEqual(24, before["full_age"])
        self.assertEqual(25, after["full_age"])
        self.assertEqual(date(2028, 2, 29), before["next_birthday"])
        self.assertEqual(1096, before["days_until_birthday"])

    def test_year_end_birth_date_rolls_birthday_into_next_year(self):
        result = self.build(date(1990, 12, 31), date(2026, 12, 30))

        self.assertEqual(35, result["full_age"])
        self.assertEqual(date(2026, 12, 31), result["next_birthday"])
        self.assertEqual(1, result["days_until_birthday"])
        self.assertEqual("염소자리", result["constellation"])

    def test_rejects_birth_date_after_reference_date(self):
        with self.assertRaisesRegex(ValueError, "기준일보다 늦을 수 없습니다"):
            self.build(date(2026, 8, 24), date(2026, 8, 23))

    def test_hand_checked_samples_match_python_and_browser_calculators(self):
        samples = (
            ("0001-01-01", "2026-01-01", {"full_age": 2025, "korean_year_age": 2025, "days_lived": 739616, "next_birthday": "2026-01-01", "days_until_birthday": 0, "zodiac": "닭", "constellation": "염소자리"}),
            ("2000-08-24", "2026-08-23", {"full_age": 25, "korean_year_age": 26, "days_lived": 9495, "next_birthday": "2026-08-24", "days_until_birthday": 1, "zodiac": "용", "constellation": "처녀자리"}),
            ("2000-08-24", "2026-08-25", {"full_age": 26, "korean_year_age": 26, "days_lived": 9497, "next_birthday": "2027-08-24", "days_until_birthday": 364, "zodiac": "용", "constellation": "처녀자리"}),
            ("2000-08-23", "2026-08-23", {"full_age": 26, "korean_year_age": 26, "days_lived": 9496, "next_birthday": "2026-08-23", "days_until_birthday": 0, "zodiac": "용", "constellation": "처녀자리"}),
            ("2000-02-29", "2025-02-28", {"full_age": 24, "korean_year_age": 25, "days_lived": 9131, "next_birthday": "2028-02-29", "days_until_birthday": 1096, "zodiac": "용", "constellation": "물고기자리"}),
            ("1990-12-31", "2026-12-30", {"full_age": 35, "korean_year_age": 36, "days_lived": 13148, "next_birthday": "2026-12-31", "days_until_birthday": 1, "zodiac": "말", "constellation": "염소자리"}),
            ("1999-12-31", "2026-01-01", {"full_age": 26, "korean_year_age": 27, "days_lived": 9498, "next_birthday": "2026-12-31", "days_until_birthday": 364, "zodiac": "토끼", "constellation": "염소자리"}),
            ("2000-01-01", "2026-01-01", {"full_age": 26, "korean_year_age": 26, "days_lived": 9497, "next_birthday": "2026-01-01", "days_until_birthday": 0, "zodiac": "용", "constellation": "염소자리"}),
            ("2000-01-20", "2026-01-20", {"full_age": 26, "korean_year_age": 26, "days_lived": 9497, "next_birthday": "2026-01-20", "days_until_birthday": 0, "zodiac": "용", "constellation": "물병자리"}),
            ("2000-02-19", "2026-02-19", {"full_age": 26, "korean_year_age": 26, "days_lived": 9497, "next_birthday": "2026-02-19", "days_until_birthday": 0, "zodiac": "용", "constellation": "물고기자리"}),
            ("2000-03-21", "2026-03-21", {"full_age": 26, "korean_year_age": 26, "days_lived": 9496, "next_birthday": "2026-03-21", "days_until_birthday": 0, "zodiac": "용", "constellation": "양자리"}),
        )
        program = r"""
const timeline = require('./static/js/life-timeline.js');
const samples = JSON.parse(process.argv[1]);
process.stdout.write(JSON.stringify(samples.map(([birthDate, asOf]) => timeline.buildLifeTimeline(birthDate, asOf))));
"""
        completed = subprocess.run(
            ["node", "-e", program, json.dumps([(birth_date, as_of) for birth_date, as_of, _ in samples])],
            cwd=Path.cwd(),
            capture_output=True,
            text=True,
            check=False,
        )

        self.assertEqual(0, completed.returncode, completed.stderr)
        browser_results = json.loads(completed.stdout)
        for (birth_iso, as_of_iso, expected), browser_result in zip(samples, browser_results):
            with self.subTest(birth_date=birth_iso, reference_date=as_of_iso):
                self.assertEqual(
                    {
                        **expected,
                        "next_birthday": date.fromisoformat(expected["next_birthday"]),
                    },
                    self.build(date.fromisoformat(birth_iso), date.fromisoformat(as_of_iso)),
                )
                self.assertEqual(
                    {
                        "fullAge": expected["full_age"],
                        "yearAge": expected["korean_year_age"],
                        "daysLived": expected["days_lived"],
                        "tenThousandDay": (date.fromisoformat(birth_iso) + timedelta(days=10_000)).isoformat(),
                        "nextBirthday": expected["next_birthday"],
                        "daysUntilBirthday": expected["days_until_birthday"],
                        "zodiac": expected["zodiac"],
                        "constellation": expected["constellation"],
                    },
                    browser_result,
                )


class LifeTimelineBrowserTests(unittest.TestCase):
    def test_browser_calculator_matches_domain_result_without_network_requests(self):
        program = r"""
const timeline = require('./static/js/life-timeline.js');
const result = timeline.buildLifeTimeline('2000-08-24', '2026-08-23');
process.stdout.write(JSON.stringify(result));
"""
        completed = subprocess.run(
            ["node", "-e", program],
            cwd=Path.cwd(),
            capture_output=True,
            text=True,
            check=False,
        )

        self.assertEqual(0, completed.returncode, completed.stderr)
        self.assertEqual(
            {
                "fullAge": 25,
                "yearAge": 26,
                "daysLived": 9495,
                "tenThousandDay": "2028-01-10",
                "nextBirthday": "2026-08-24",
                "daysUntilBirthday": 1,
                "zodiac": "용",
                "constellation": "처녀자리",
            },
            json.loads(completed.stdout),
        )
        javascript = Path("static/js/life-timeline.js").read_text(encoding="utf-8")
        self.assertNotIn("fetch(", javascript)
        self.assertNotIn("XMLHttpRequest", javascript)

    def test_submit_renders_and_clears_results_without_tracking(self):
        program = r"""
const assert = require('node:assert/strict');
const listeners = {};
const events = [];
function element() {
  return {
    value: '', hidden: true, innerHTML: '', dataset: {}, listeners: {},
    classList: { add() {}, remove() {} },
    addEventListener(name, listener) { this.listeners[name] = listener; },
    querySelector() { return button; },
    closest() { return null; },
    setAttribute() {},
    removeAttribute() {},
    toggleAttribute() {},
    focus() {},
    scrollIntoView() {},
  };
}
const form = element();
const button = element();
form.dataset.today = '2026-08-23';
const input = element();
const error = element();
const result = element();
const slots = ['fullAge', 'yearAge', 'daysLived', 'birthdayDday', 'nextBirthday', 'birthdayMessage', 'birthProfile',
  'tenThousandDay', 'tenThousandStatus']
  .map(timelineValue => ({dataset: {timelineValue}, textContent: ''}));
const value = key => slots.find(slot => slot.dataset.timelineValue === key).textContent;
result.querySelectorAll = () => slots;
const elements = {
  'life-timeline-form': form,
  'life-birth-date': input,
  'life-timeline-error': error,
  'life-timeline-result': result
};
global.window = {
  AgeCalcDateRules: require('./static/js/date-rules.js'),
  AgeCalcTracking: {trackEvent() { assert.fail('tracking is disabled on this page'); }},
  matchMedia() { return {matches: true}; },
};
global.document = {
  addEventListener(name, listener) { listeners[name] = listener; },
  dispatchEvent(event) { events.push(event.type); },
  querySelector() { return null; },
  getElementById(id) { return elements[id]; },
};
require('./static/js/life-timeline.js');
listeners.DOMContentLoaded();
let cancelled = false;
const event = {preventDefault() { cancelled = true; }};
input.value = '20000824';
form.listeners.submit(event);
assert.equal(cancelled, true);
assert.equal(result.hidden, false);
assert.match(slots[0].textContent, /만 25세/);
assert.equal(value('tenThousandDay'), '2028년 1월 10일');
assert.equal(events.at(-1), 'agecalc:result-completed');
for (const [birthDate, daysLived, status] of [
  ['19990408', '9,999일', /1일 남/],
  ['19990407', '10,000일', /오늘/],
  ['19990406', '10,001일', /지났/],
]) {
  input.value = birthDate;
  input.listeners.input();
  assert.equal(result.hidden, true);
  assert.equal(value('tenThousandDay'), '');
  assert.equal(value('tenThousandStatus'), '');
  form.listeners.submit(event);
  assert.equal(result.hidden, false);
  assert.equal(value('daysLived'), daysLived);
  assert.match(value('tenThousandStatus'), status);
}
form.listeners.reset();
assert.equal(result.hidden, true);
assert.equal(value('tenThousandDay'), '');
assert.equal(value('tenThousandStatus'), '');
input.value = '20260824';
input.listeners.input();
form.listeners.submit(event);
assert.equal(result.hidden, true);
assert.equal(events.at(-1), 'agecalc:result-cleared');
assert.match(error.textContent, /미래 날짜/);
assert.equal(value('tenThousandDay'), '');
assert.equal(value('tenThousandStatus'), '');
"""
        completed = subprocess.run(
            ["node", "-e", program],
            cwd=Path.cwd(),
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(0, completed.returncode, completed.stderr)


class LifeTimelinePageTests(unittest.TestCase):
    def setUp(self):
        app.config.update(TESTING=True)
        self.client = app.test_client()

    def test_page_uses_a_client_only_form_without_third_party_loaders(self):
        response = self.client.get("/life-timeline")
        html = response.get_data(as_text=True)

        self.assertEqual(200, response.status_code)
        self.assertIn("<title>내 생애 타임라인 계산기 | AgeCalc</title>", html)
        self.assertIn("<h1>내 생애 타임라인 계산기</h1>", html)
        self.assertIn('id="life-birth-date"', html)
        self.assertNotIn('name="birth_date"', html)
        self.assertIn("life-timeline.js", html)
        self.assertIn('id="life-timeline-result"', html)
        past_card = html.split('data-timeline-value="daysLived"', 1)[1].split("</article>", 1)[0]
        self.assertIn('data-timeline-value="tenThousandDay"', past_card)
        self.assertIn('data-timeline-value="tenThousandStatus"', past_card)
        self.assertIn("<noscript>", html)
        self.assertIn("noindex", html)
        self.assertEqual("no-referrer", response.headers["Referrer-Policy"])
        for consent in ("accepted", "rejected"):
            self.client.set_cookie("cookieConsent", consent)
            html = self.client.get("/life-timeline").get_data(as_text=True)
            for marker in ("js/clarity-init.js", "js/analytics.js", "js/cookie-consent.js",
                           'id="tracking-config"', 'id="cookie-banner"', "pagead2.googlesyndication.com"):
                self.assertNotIn(marker, html)

    def test_empty_state_prioritizes_the_form_without_a_decorative_orbit(self):
        html = self.client.get("/life-timeline").get_data(as_text=True)
        hero = html.split('<section class="hero-band life-timeline-hero calculator-page-heading">', 1)[1].split("</section>", 1)[0]
        form_section = html.split('<section class="section-shell direct-answer">', 1)[1].split("</section>", 1)[0]

        self.assertNotIn('class="life-orbit"', hero)
        self.assertIn('id="life-timeline-form"', form_section)

    def test_legacy_query_redirects_without_echo_and_post_is_not_allowed(self):
        for query in ("birth_date=2000-08-24", "birth_date=20000824&birth_date=20000825", "unexpected=20000824", "&&"):
            with self.subTest(query=query):
                response = self.client.get(f"/life-timeline?{query}")
                self.assertEqual(302, response.status_code)
                self.assertEqual("/life-timeline", response.headers["Location"])
                self.assertEqual("no-store", response.headers["Cache-Control"])
                self.assertEqual("no-referrer", response.headers["Referrer-Policy"])
                self.assertIn("noindex", response.headers["X-Robots-Tag"])
                self.assertNotIn("2000", response.get_data(as_text=True))
        response = self.client.post("/life-timeline", data={"birth_date": "2000-08-24"})
        self.assertEqual(405, response.status_code)


if __name__ == "__main__":
    unittest.main()
