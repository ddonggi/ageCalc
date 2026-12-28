"""Regression cases for the two education selectors and their public URLs."""

import re
import unittest
from datetime import date
from unittest.mock import patch

import app

COLLEGE = "/college-entry-year-calculator"
SCHOOL = "/grade-birth-year-table"


class EducationCalculatorTests(unittest.TestCase):
    def setUp(self):
        self.client = app.app.test_client()

    def get(self, path, today=date(2026, 12, 31)):
        with patch.object(app, "_current_local_date", return_value=today):
            return self.client.get(path)

    def private_result(self, path, base, today):
        response = self.get(path, today)
        self.assertEqual(response.status_code, 200, path)
        html = response.get_data(as_text=True)
        self.assertIn("noindex", response.headers.get("X-Robots-Tag", ""))
        self.assertIn('<meta name="robots" content="noindex,follow"', html)
        self.assertIn(f'rel="canonical" href="{app.SITE_BASE_URL}{base}"', html)
        return html

    def test_cohort_lower_bound_stays_fixed_at_new_year(self):
        for today in (date(2026, 12, 31), date(2027, 1, 1), date(2028, 1, 1)):
            page = self.get(COLLEGE, today).get_data(as_text=True)
            for year in (2004, 2005, 2006, 2007, 2022, today.year + 1):
                with self.subTest(today=today, entry=year):
                    cohort = f"{year % 100:02d}학번"
                    self.assertIn(f"{cohort} ({year}년 입학)", page)
                    html = self.private_result(f"{COLLEGE}?year={year}", COLLEGE, today)
                    self.assertIn(f"<h1>{cohort} 나이·몇년생 확인</h1>", html)
                    birth = year - 19
                    age = today.year - birth
                    self.assertIn(
                        f"{birth}년생이며, {today.year}년 기준 연나이 {age}세·만 {age - 1}~{age}세",
                        html,
                    )
            for year in (2003, today.year + 2):
                self.assertEqual(
                    self.get(f"{COLLEGE}?year={year}", today).status_code, 302
                )

    def test_only_the_existing_featured_years_have_their_own_canonical(self):
        for year in (2024, 2025, 2026):
            path = f"{COLLEGE}?year={year}"
            response = self.get(path)
            self.assertEqual(response.status_code, 200)
            self.assertNotIn("noindex", response.headers.get("X-Robots-Tag", ""))
            self.assertIn(
                f'rel="canonical" href="{app.SITE_BASE_URL}{path}"',
                response.get_data(as_text=True),
            )

    def test_all_grades_across_school_year_boundary(self):
        for today, school_year in [(date(2027, 2, 28), 2026), (date(2027, 3, 1), 2027)]:
            for stage, label, offset, count in [
                ("elementary", "초", 7, 6),
                ("middle", "중", 13, 3),
                ("high", "고", 16, 3),
            ]:
                for grade in range(1, count + 1):
                    with self.subTest(today=today, stage=stage, grade=grade):
                        path = f"{SCHOOL}?stage={stage}&grade={grade}"
                        html = self.private_result(path, SCHOOL, today)
                        self.assertIn(f"<h1>{label}{grade} 나이와 출생연도</h1>", html)
                        self.assertIn(
                            f"{label}{grade}은 보통 {school_year - offset - grade + 1}년생입니다",
                            html,
                        )

    def test_impossible_combination_preserves_school_without_a_false_result(self):
        for stage, grade in [("middle", "4"), ("high", "6"), ("middle", "")]:
            with self.subTest(stage=stage, grade=grade):
                html = self.private_result(
                    f"{SCHOOL}?stage={stage}&grade={grade}", SCHOOL, date(2026, 12, 31)
                )
                self.assertRegex(html, rf'<option value="{stage}"[^>]* selected')
                self.assertNotIn('class="section-card birth-year-summary"', html)
                notice = re.search(r'id="grade-notice"[^>]*>([^<]+)', html)
                self.assertIsNotNone(notice)
                self.assertIn("선택해 주세요", notice.group(1))

    def test_malformed_queries_still_redirect(self):
        for params in (
            "stage=x&grade=1",
            "stage=middle&grade=02",
            "stage=middle&grade=3&grade=4",
            "stage=high&grade=x",
            "stage=high&grade=9",
            "stage=middle&grade=2&extra=1",
        ):
            with self.subTest(params=params):
                response = self.get(f"{SCHOOL}?{params}")
                self.assertEqual(response.status_code, 302)
                self.assertEqual(response.location, SCHOOL)
