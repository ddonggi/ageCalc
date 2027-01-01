import re
import unittest
from datetime import date
from unittest.mock import patch

from app import app


class AgeExplanationTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def get_html(self, path, today):
        with patch("app._current_local_date", return_value=date.fromisoformat(today)):
            response = self.client.get(path)
        self.assertEqual(response.status_code, 200)
        return response.get_data(as_text=True)

    def test_formula_follows_the_calculated_age(self):
        cases = (
            ("20260615", "2026-06-15", 0, "오늘이 생일이라 2026 − 2026 = 만 0세"),
            ("20000615", "2026-06-14", 25, "올해 생일 전이라 2026 − 2000 − 1 = 만 25세"),
            ("20000615", "2026-06-15", 26, "오늘이 생일이라 2026 − 2000 = 만 26세"),
            ("20000615", "2026-06-16", 26, "올해 생일이 지나 2026 − 2000 = 만 26세"),
            ("20001231", "2026-12-31", 26, "오늘이 생일이라 2026 − 2000 = 만 26세"),
            ("20001231", "2027-01-01", 26, "올해 생일 전이라 2027 − 2000 − 1 = 만 26세"),
            ("20000101", "2027-01-01", 27, "오늘이 생일이라 2027 − 2000 = 만 27세"),
        )
        for birth, today, age, explanation in cases:
            with self.subTest(birth=birth, today=today):
                html = self.get_html(f"/age?birth_date={birth}", today)
                self.assert_formula(html, age, explanation)

    def assert_formula(self, html, age, explanation):
        self.assertEqual(re.findall(r'id="age-number">(\d+)</strong>', html), [str(age)])
        formula = re.search(r'class="age-answer"[^>]*>.*?</div>\s*<p class="age-formula">(.*?)</p>', html, re.S)
        self.assertIsNotNone(formula)
        self.assertEqual(" ".join(re.sub("<[^>]*>", "", formula[1]).split()), explanation)

    def test_february_29_formula_and_next_birthday_use_distinct_rules(self):
        cases = (
            ("2025-02-28", 24, "평년 3월 1일 전 2025 − 2000 − 1 = 만 24세", "D-1096"),
            ("2025-03-01", 25, "평년 3월 1일부터 2025 − 2000 = 만 25세", "D-1095"),
            ("2025-12-31", 25, "평년 3월 1일부터 2025 − 2000 = 만 25세", "D-790"),
        )
        for today, age, explanation, countdown in cases:
            for query in ("20000229", "20000125&calendar_type=lunar"):
                with self.subTest(today=today, query=query):
                    html = self.get_html(f"/age?birth_date={query}", today)
                    if "lunar" in query:
                        self.assertIn("양력 환산: 2000-02-29", html)
                        next_birthday = "음력 생일 D-day는 별도 기준 확인이 필요합니다"
                    else:
                        next_birthday = countdown
                    self.assertIn(f"다음 생일</dt><dd>{next_birthday}</dd>", html)
                    self.assert_formula(html, age, explanation)

    def test_february_29_in_a_leap_year_keeps_the_actual_birthday(self):
        for query, label in (("20000229", "생일"), ("20000125&calendar_type=lunar", "양력 생일")):
            with self.subTest(query=query):
                html = self.get_html(f"/age?birth_date={query}", "2024-02-29")
                self.assert_formula(html, 24, f"오늘이 {label}이라 2024 − 2000 = 만 24세")

    def test_regular_lunar_month_uses_converted_year_and_birthday(self):
        for day, age, explanation in (
            ("06", 25, "양력 생일 전이라 2026 − 2000 − 1 = 만 25세"),
            ("07", 26, "오늘이 양력 생일이라 2026 − 2000 = 만 26세"),
            ("08", 26, "양력 생일이 지나 2026 − 2000 = 만 26세"),
        ):
            with self.subTest(day=day):
                html = self.get_html("/age?birth_date=19991201&calendar_type=lunar", f"2026-01-{day}")
                self.assertIn("양력 환산: 2000-01-07", html)
                self.assert_formula(html, age, explanation)
                self.assertIn("연나이</dt><dd>26세</dd>", html)

        with patch("app._current_local_date", return_value=date(2026, 1, 7)):
            response = self.client.post("/age", data={"calendar_type": "lunar", "birth_date": "1999-12-01"})
        self.assertEqual(set(response.get_json()), {"success", "age", "message", "solar_birth_year"})

    def test_year_only_shows_both_cases_without_assuming_a_birthday(self):
        for today, year, before, since, annual in (
            ("2026-06-15", 2000, "만 25세", "만 26세", "26세"),
            ("2026-12-31", 2026, "해당 없음", "만 0세", "0세"),
            ("2027-01-01", 2026, "만 0세", "만 1세", "1세"),
        ):
            with self.subTest(today=today, year=year):
                html = self.get_html(f"/age-comparison-table?year={year}", today)
                summary = re.search(r'<article class="section-card birth-year-summary">(.*?)</article>', html, re.S)
                self.assertIsNotNone(summary)
                cards = re.findall(r"<strong>(.*?)</strong>\s*<span>(.*?)</span>", summary[1])
                self.assertEqual(cards, [("생일 전", before), ("생일 당일부터", since), ("연나이", annual)])
                self.assertNotRegex(summary[1], r"[-−]\s*\d+세")

    def test_no_explanation_on_empty_invalid_or_future_input(self):
        self.assertNotIn('class="age-formula"', self.get_html("/age", "2026-06-15"))
        for query, error in (
            ("?birth_date=20250229", "올바른 날짜 형식"),
            ("?birth_date=20270101", "미래의 생년월일"),
            ("?birth_date=19920131&calendar_type=lunar", "지원하지 않거나 존재하지 않는 음력"),
            ("?birth_date=x", "숫자 8자리"),
        ):
            with self.subTest(query=query):
                html = self.get_html("/age" + query, "2026-06-15")
                self.assertNotIn('class="age-formula"', html)
                self.assertIn(error, html)
        with patch("app._current_local_date", return_value=date(2026, 6, 15)):
            for year in ("2027", "x"):
                response = self.client.get(f"/age-comparison-table?year={year}")
                self.assertEqual((response.status_code, response.location), (302, "/age-comparison-table"))
