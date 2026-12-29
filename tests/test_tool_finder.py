"""Public discovery policy: never turn registry metadata into unrestricted links."""
import unittest
from tests.holiday_review_fixture import reviewed_calendar
from copy import deepcopy
from content import tool_finder
from content.calculator_catalog import CALCULATORS
from content.page_registry import STATIC_PAGE_REGISTRY

EXPECTED_CURATED_TOOLS = (('age', '/age', 'age', 0, ('만나이', '만 나이')), ('annual_age_calculator', '/annual-age-calculator', 'age', 1, ('연도별 나이',)), ('age_gap_calculator', '/age-gap-calculator', 'age', 2, ('나이 차이',)), ('age_comparison_table', '/age-comparison-table', 'age', 3, ('나이 비교',)), ('birth_year_age_table', '/birth-year-age-table', 'age', 4, ('출생연도', '몇년생', '몇 년생', '몇살', '몇 살', '나이표')), ('birth_year_zodiac_table', '/birth-year-zodiac-table', 'age', 5, ('띠',)), ('baby_months', '/baby-months', 'age', 6, ('아기 월령',)), ('baby_months_table', '/baby-months-table', 'age', 7, ('개월 수',)), ('parent_child', '/parent-child', 'age', 8, ('부모 자녀',)), ('school_grade_calculator', '/school-grade-calculator', 'school', 9, ('학년', '초등학교 입학', '초등 입학', '중학교 입학', '고등학교 입학', '취학')), ('college_entry_year_calculator', '/college-entry-year-calculator', 'school', 10, ('대학 학번',)), ('grade_birth_year_table', '/grade-birth-year-table', 'school', 11, ('학년별 출생연도', '초1', '초2', '초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '초등학교', '중학교', '고등학교')), ('d_day', '/d-day', 'anniversary', 12, ('디데이', '수능', '시험일', '수능디데이', '수능100일', '수능 성적 통지일', '수능 성적 발표일', '수능 성적표 발표일')), ('birthday_dday_calculator', '/birthday-dday-calculator', 'anniversary', 13, ('생일',)), ('hundred_day_calculator', '/100-day-calculator', 'anniversary', 14, ('백일', '100일', '첫돌', '천일', '1000일')), ('dog', '/dog', 'pets', 15, ('강아지',)), ('cat', '/cat', 'pets', 16, ('고양이',)), ('pet_age_table', '/pet-age-table', 'pets', 17, ('반려동물',)), ('pet_months_table', '/pet-months-table', 'pets', 18, ('반려동물',)), ('days_between_dates', '/days-between-dates', 'anniversary', 19, ('날짜 차이', '기간', '근속기간', '재직기간', '입사일')), ('date_add_subtract', '/date-add-subtract-calculator', 'anniversary', 20, ('날짜 더하기', '날짜 빼기', 'ISO 주차', '연간 진행률')), ('time_duration_calculator', '/time-duration-calculator', 'work_time', 21, ('휴게시간', '익일', '근무시간', '점심시간 제외', '출퇴근', '일한 시간', '퇴근 시각', '퇴근 시간', '퇴근 계산기')), ('lunar_birthday', '/lunar-birthday-calculator', 'anniversary', 22, ('음력 생일',)), ('weekly_work_hours_calculator', '/weekly-work-hours-calculator', 'work_time', 23, ('주간 근무시간', '주간 시간', '근무표')), ('world_time_converter', '/world-time-converter', 'work_time', 24, ('세계시간', '시차', '회의시간', 'UTC')), ('korean_holiday_calendar', '/korean-holiday-calendar', 'anniversary', 25, ('2027 공휴일', '대체공휴일', '공휴일 달력', '전국 관공서 휴일')),
    ('shift_calendar', '/shift-calendar', 'work_time', 26, ('교대근무', '교대 근무표', '교대표', '주주야야휴휴')),
    ('study_plan_calculator', '/study-plan-calculator', 'school', 27, ('공부 계획', '하루 공부량', '시험 계획표')),
    ('lecture_time_calculator', '/lecture-time-calculator', 'school', 28, ('인강 배속', '완강 시간', '강의 시간')),
    ('meeting_planner', '/meeting-planner', 'work_time', 29, ('회의 플래너', '해외 회의', '겹치는 시간')),
    ('wedding_anniversary_calendar', '/wedding-anniversary-calendar', 'anniversary', 30, ('결혼기념일', '결혼 주년', '결혼 몇 주년')),
    ('pet_anniversary_calendar', '/pet-anniversary-calendar', 'pets', 31, ('입양기념일', '반려동물 생일', '입양일')),
    ('presentation_timer_planner', '/presentation-timer-planner', 'school', 32, ('발표 시간', '슬라이드 시간', '발표 연습')),
    ('running_pace_calculator', '/running-pace-calculator', 'sports', 33, ('러닝 페이스', '마라톤', '달리기', '페이스표')),
    ('deposit_interest_calculator', '/deposit-interest-calculator', 'finance', 34, ('은행 이자', '정기예금', '적금 만기')),
    ('percentage_calculator', '/percentage-calculator', 'math', 35, ('퍼센트', '할인 역산', '증가율')),
    ('hourly_pay_calculator', '/hourly-pay-calculator', 'pay-work', 36, ('주급', '알바 급여', '기본급')),
    ('savings_goal_calculator', '/savings-goal-calculator', 'finance', 37, ('목돈 마련', '저축 계획', '월 저축액')),
    ('vat_calculator', '/vat-calculator', 'tax', 38, ('부가가치세', '공급대가')),
    ('lottery_tax_calculator', '/lottery-tax-calculator', 'tax', 39, ('로또 실수령액', '복권 세금')),
    ('gift_tax_calculator', '/gift-tax-calculator', 'tax', 40, ('증여재산공제', '현금 증여')),
    ('four_insurance_calculator', '/four-insurance-calculator', 'pay-work', 41, ('사회보험료', '국민연금', '건강보험')),
    ('salary_calculator', '/salary-calculator', 'pay-work', 42, ('연봉 실수령액', '세후 월급')),
    ('bmi_calculator', '/bmi-calculator', 'health-family', 43, ('비만도', '체질량지수', '체지방')),
    ('baby_blood_type_calculator', '/baby-blood-type-calculator', 'health-family', 44, ('자녀 혈액형', 'ABO 유전')),
    ('lunch_menu_picker', '/lunch-menu-picker', 'daily-tools', 45, ('오늘 점심', '점심메뉴 추천')),
    ('nickname_generator', '/nickname-generator', 'daily-tools', 46, ('닉네임 추천', '닉네임 만들기')))

class ToolFinderTests(unittest.TestCase):
    def test_reviewed_full_curation_fixture(self):
        self.assertEqual(tuple((x["endpoint"], x["path"], x["group"], x["order"], x["aliases"]) for x in tool_finder.build_tool_finder_items()), EXPECTED_CURATED_TOOLS + tuple(
            (item["key"], "/" + item["slug"], "school" if item["hub"] == "education" else item["hub"], order, tuple(item.get("aliases", ())))
            for order, item in enumerate(CALCULATORS, start=47)
        ))

    def test_reviewed_current_candidates(self):
        items = tool_finder.build_tool_finder_items()
        self.assertEqual(len(items), 547)
        self.assertEqual(len({item['path'] for item in items}), 547)
        self.assertTrue({'/100-day-calculator', '/time-duration-calculator', '/date-add-subtract-calculator', '/lunar-birthday-calculator'}.issubset({x['path'] for x in items}))

    def test_unpublished_nonindexable_and_foreign_only_excluded(self):
        for field, value in [('indexable', False), ('release_batch', 'future'), ('supported_locales', ('en',))]:
            pages = deepcopy(STATIC_PAGE_REGISTRY)
            for page in pages:
                if page['endpoint'] == 'age': page[field] = value
            self.assertNotIn('age', {x['endpoint'] for x in tool_finder.build_tool_finder_items(pages=pages)})

    def test_rejects_invalid_paths_and_unregistered_routes(self):
        for bad in ['https://evil.test', '//evil.test', '#', 'javascript:alert(1)', '/age?q=secret', '/age#x', '/blog/drafts/x']:
            pages = deepcopy(STATIC_PAGE_REGISTRY)
            for page in pages:
                if page['endpoint'] == 'age': page['path'] = bad
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                tool_finder.build_tool_finder_items(pages=pages)
        with self.assertRaises(ValueError):
            tool_finder.build_tool_finder_items(registered_paths={})

    def test_rejects_duplicates_and_unknown_candidates(self):
        pages = deepcopy(STATIC_PAGE_REGISTRY)
        for page in pages:
            if page['endpoint'] == 'dog': page['path'] = '/age'
        with self.assertRaises(ValueError): tool_finder.build_tool_finder_items(pages=pages)
        with self.assertRaises(ValueError): tool_finder.build_tool_finder_items(pages=())

    def test_registry_is_title_and_summary_source(self):
        source = {p['endpoint']: p for p in STATIC_PAGE_REGISTRY}
        for item in tool_finder.build_tool_finder_items():
            self.assertEqual(item['title'], source[item['endpoint']]['title'])
            self.assertEqual(item['summary'], source[item['endpoint']]['search_intent'])


class ToolFinderHomeTests(unittest.TestCase):
    # This contract checks the reviewed, available snapshot; expiry has separate coverage.
    @reviewed_calendar()
    def test_home_routes_and_ssr_discovery(self):
        from app import app
        from html.parser import HTMLParser
        class Elements(HTMLParser):
            def __init__(self, html):
                super().__init__(); self.elements = []; self.feed(html)
            def handle_starttag(self, tag, attrs):
                self.elements.append((tag, dict(attrs)))
        with app.test_client() as client:
            response = client.get('/')
            self.assertEqual(response.status_code, 200)
            html = response.get_data(as_text=True)
            elements = Elements(html).elements
            self.assertEqual(len([a for t,a in elements if 'data-tool-endpoint' in a]), 547)
            input_attrs = next(a for t,a in elements if a.get('id') == 'tool-finder-input')
            self.assertNotIn('name', input_attrs)
            self.assertTrue(any('hidden' in a for t,a in elements if 'data-tool-controls' in a))
            for item in tool_finder.build_tool_finder_items():
                with self.subTest(endpoint=item['endpoint']):
                    rules = [r for r in app.url_map.iter_rules() if r.endpoint == item['endpoint']]
                    self.assertEqual([r.rule for r in rules], [item['path']])
                    page = client.get(item['path'])
                    self.assertEqual(page.status_code, 200)
                    self.assertIn('href="https://agecalc.cloud' + item['path'] + '"', page.get_data(as_text=True))

if __name__ == '__main__': unittest.main()
