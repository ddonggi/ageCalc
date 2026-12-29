import json
import re
import unittest
from datetime import date
from unittest.mock import patch

import app
from tests.test_blog_discovery import FakeSession, make_post


class LookupTests(unittest.TestCase):
    def get(self, path, when=date(2026, 12, 28)):
        with patch.object(app, "_current_local_date", return_value=when):
            res = app.app.test_client().get(path)
        self.assertEqual(res.status_code, 200, path)
        return res.get_data(as_text=True)

    def test_current_birth_year_never_shows_negative_age(self):
        for year in (2026, 2027):
            page = self.get(f"/birth-year-age-table?year={year}", date(year, 1, 1))
            self.assertNotIn("만 -1세", page)
            self.assertIn("만 0세", page)

    def test_year_and_inverse_age_inputs(self):
        page = self.get("/birth-year-age-table", date(2027, 1, 1))
        self.assertIn('id="lookup-year"', page)
        self.assertIn('id="lookup-age"', page)
        self.assertIn('data-reference-year="2027"', page)
        self.assertIn("몇 년생", page)
        self.assertIn('name="year"', page)
        self.assertIn("1927년생", page)
        self.assertNotIn("1926년생", page)

    def test_school_turnover_is_in_march(self):
        for when, year, grade in (
            (date(2026, 12, 31), 2027, "초등학교 1학년"),
            (date(2027, 2, 28), 2027, "초등학교 1학년"),
            (date(2027, 3, 1), 2028, "초등학교 2학년"),
        ):
            text = self.get("/school-grade-calculator?year=2020", when)
            self.assertIn(f"{year}학년도 예상", text)
            self.assertIn(grade, text.split(f"{year}학년도 예상")[1][:120])
            self.assertIn('id="lookup-year"', text)

    def test_cohort_links_only_offer_supported_results(self):
        for year, cohort in ((1985, 2004), (2000, 2019), (2008, 2027)):
            page = self.get(f"/birth-year-age-table?year={year}")
            self.assertIn(f'href="/college-entry-year-calculator?year={cohort}"', page)
        for year in (1984, 2009):
            page = self.get(f"/birth-year-age-table?year={year}")
            self.assertNotIn(
                f'href="/college-entry-year-calculator?year={year + 19}"', page
            )

    def test_home_finder(self):
        page = self.get("/")
        items = json.loads(
            re.search(r'id="tool-finder-data"[^>]*>(.*?)</script>', page, re.DOTALL)[1]
        )
        aliases = {i["path"]: i["aliases"] for i in items}
        self.assertIn("몇년생", aliases["/birth-year-age-table"])
        self.assertIn("중1", aliases["/grade-birth-year-table"])
        self.assertLess(
            page.index("home-quick-tools"), page.index('class="tool-finder-list"')
        )

    def test_article_current_year_and_metadata_stay_together(self):
        slug = "2000-birth-year-age"
        with (
            patch.object(
                app, "SessionLocal", return_value=FakeSession([make_post(slug)])
            ),
            patch.object(app, "_is_blog_public_indexable", return_value=True),
        ):
            for year, age in ((2027, 27), (2026, 26), (2028, 28)):
                page = self.get("/blog/" + slug, date(year, 1, 1))
                self.assertIn(str(year), re.search(r"<title>(.*?)</title>", page)[1])
                self.assertIn(f"생일 전 만 {age - 1}세", page)
                self.assertIn(f"연나이 {age}세", page)
                self.assertIn('href="/birth-year-age-table?year=2000"', page)
                schemas = [
                    json.loads(s)
                    for s in re.findall(
                        r"<script[^>]+application/ld\+json[^>]*>(.*?)</script>",
                        page,
                        re.DOTALL,
                    )
                ]
                article = next(s for s in schemas if s.get("@type") == "BlogPosting")
                self.assertIn(str(year), article["headline"])
                faq = next(s for s in schemas if s.get("@type") == "FAQPage")
                self.assertIn(str(year), faq["mainEntity"][0]["name"])

    def test_school_guide_links_to_next_year(self):
        slug = "2026-school-entry-birth-year"
        with patch.object(
            app, "SessionLocal", return_value=FakeSession([make_post(slug)])
        ):
            page = self.get("/blog/" + slug)
        self.assertIn('href="/school-grade-calculator?year=2020#preview-2027"', page)
        self.assertNotIn('href="/school-entry-year-table"', page)

    def test_reading_tool_titles_identify_book_or_text(self):
        for lang in ("es", "pt-br", "zh-cn", "en"):
            with self.subTest(lang=lang):
                titles = []
                for tool in ("book", "text"):
                    page = self.get(f"/{lang}/{tool}-reading-time-calculator")
                    titles.append(re.search("<title>(.*?)</title>", page)[1].casefold())
                self.assertNotEqual(*titles)

    def test_zodiac_birth_year_selection_links_to_same_year_and_boundary(self):
        for year in (1926, 2000, 2026):
            page = self.get(f"/birth-year-zodiac-table?year={year}")
            self.assertIn('id="lookup-year"', page)
            self.assertIn(f'href="/birth-year-age-table?year={year}"', page)
            self.assertIn('href="#zodiac-boundary"', page)
            self.assertIn('id="zodiac-boundary"', page)

    def test_article_preserves_2026_reference_across_rollover(self):
        with patch.object(app, "_current_local_date", return_value=date(2027, 1, 1)):
            article = app._article_for_view("2000-birth-year-age")
            rows = str(article["comparison_rows"])
            self.assertIn("2026년 만나이", rows)
            self.assertIn("생일 전 25세", rows)
            self.assertIn("2027년 만나이", rows)
            self.assertIn("생일 전 26세", rows)
            self.assertEqual(article["expires_at"], "2027-01-31")

    def test_age_and_school_metadata_use_different_years_until_march(self):
        when = date(2027, 2, 28)
        for url, phrase in (
            ("/birth-year-age-table", "2027년 기준"),
            ("/school-grade-calculator", "2026학년도와 2027학년도"),
        ):
            page = self.get(url, when)
            desc = re.search(r'<meta name="description" content="([^"]+)"', page)[1]
            self.assertIn(phrase, desc)
        selected = self.get("/birth-year-age-table?year=2010", when)
        self.assertIn(
            "2010년생",
            re.search(r'<meta name="description" content="([^"]+)"', selected)[1],
        )
        self.assertIn(
            'href="https://agecalc.cloud/birth-year-age-table?year=2010"', selected
        )
