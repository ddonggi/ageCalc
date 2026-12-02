from __future__ import annotations
from content.korean_holiday_copy import HOLIDAY_COPY

from content.calculator_catalog import CALCULATORS, CATALOG_LASTMOD, NEW_HUB_TITLES
from content.guide_pages import GUIDE_PAGES
from content.hub_pages import HUB_PAGE_BY_KEY, HUB_PAGES, LOCALIZED_HUB_LOCALES
from content.locale_config import ALL_LOCALES, locale_path
from content.photo_tools import GLOBAL_TOOLS, KOREAN_TOOLS, PHOTO_TOOLS


FINANCE_CALCULATOR_KEYS = (
    'deposit_interest_calculator', 'percentage_calculator', 'hourly_pay_calculator', 'savings_goal_calculator',
)

# These are functional equivalents; Korean paths remain the established paths.
LOCALIZED_PAGE_SETTINGS = {
    **{item['key']: {'slug': item['slug'], 'template': 'partials/catalog-calculator.html',
                    'lastmod': item['lastmod'], 'register_ko': True}
       for item in CALCULATORS},
    **{key: {'slug': key.replace('_', '-'), 'template': f'partials/{template}.html',
             'lastmod': '2026-12-01', 'register_ko': True}
       for key, _, _, _, template, _ in GLOBAL_TOOLS},
    **{key: {'slug': key.replace('_', '-'), 'template': 'partials/finance-localized.html', 'lastmod': '2026-11-30'}
       for key in FINANCE_CALCULATOR_KEYS},
    'lunar_birthday': {'slug': 'lunar-birthday-calculator', 'template': 'partials/regional-calculator.html', 'register_ko': True, 'lastmod': '2026-09-15'},
    'business_days': {'slug': 'business-days-calculator', 'template': 'partials/regional-calculator.html', 'lastmod': '2026-09-15'},
    'school_year': {'slug': 'school-year-calculator', 'template': 'partials/regional-calculator.html', 'lastmod': '2026-09-15'},
    'birth_date_range': {'slug': 'date-of-birth-calculator', 'template': 'partials/regional-calculator.html', 'lastmod': '2026-09-15'},
    'japanese_era': {'slug': 'japanese-era-converter', 'template': 'partials/regional-calculator.html', 'lastmod': '2026-09-15'},
    'date_add_subtract': {'slug': 'date-add-subtract-calculator', 'template': 'partials/global-calculator.html', 'register_ko': True, 'lastmod': '2026-10-25'},
    'days_between_dates': {'slug': 'days-between-dates', 'template': 'partials/global-calculator.html', 'register_ko': True, 'lastmod': '2026-09-10'},
    'time_duration_calculator': {'slug': 'time-duration-calculator', 'template': 'time-duration-calculator.html', 'lastmod': '2026-11-30'},
    'age': {'slug': 'age-calculator', 'template': 'age.html'},
    'birthday_dday_calculator': {'slug': 'birthday-dday-calculator', 'template': 'birthday-dday-calculator.html'},
    'd_day': {'slug': 'd-day', 'template': 'd-day.html'},
    'baby_months': {'slug': 'baby-months', 'template': 'baby-months.html'},
    'hundred_day_calculator': {'slug': '100-day-calculator', 'template': '100-day-calculator.html'},
    'age_gap_calculator': {'slug': 'age-gap-calculator', 'template': 'age-gap-calculator.html'},
}


CATALOG_CALCULATOR_PATHS = frozenset(
    locale_path(locale, item['slug']) for item in CALCULATORS for locale in item['locales']
)

# Keep user inputs out of third-party collection on these calculator pages.
PRIVACY_NO_THIRD_PARTY_PATHS = frozenset({
    *CATALOG_CALCULATOR_PATHS,
    *(locale_path(locale, LOCALIZED_PAGE_SETTINGS[key]['slug'])
      for key in FINANCE_CALCULATOR_KEYS for locale in ALL_LOCALES),
    *(locale_path(locale, key.replace('_', '-'))
      for key, _, _, _, _, _ in GLOBAL_TOOLS for locale in ALL_LOCALES),
    *(locale_path('ko', key.replace('_', '-')) for key, _, _, _, _, _ in KOREAN_TOOLS),
    "/world-time-converter",
    *(locale_path(locale, LOCALIZED_PAGE_SETTINGS['time_duration_calculator']['slug']) for locale in ALL_LOCALES),
    "/weekly-work-hours-calculator",
    "/study-plan-calculator",
    "/lecture-time-calculator",
    "/meeting-planner",
    "/wedding-anniversary-calendar",
    "/pet-anniversary-calendar",
    "/presentation-timer-planner",
    "/running-pace-calculator",
    "/shift-calendar",
    "/100-day-calculator",
    "/birthday-dday-calculator",
    "/life-timeline",
    "/days-between-dates",
    "/date-add-subtract-calculator",
    "/d-day",
})

CONTENT_ACTIONS = frozenset({"keep", "strengthen", "merge", "noindex"})
PUBLIC_RELEASE_BATCHES = frozenset({"existing", "foundation"})
REQUIRED_PAGE_FIELDS = frozenset(
    {
        "key",
        "endpoint",
        "route_values",
        "path",
        "hub",
        "title",
        "search_intent",
        "content_action",
        "indexable",
        "release_batch",
        "lastmod",
        "priority",
        "related_endpoints",
        "related_link_groups",
    }
)


def _related_link_groups(
    endpoint: str,
    related_endpoints: tuple[str, ...],
) -> dict[str, tuple[str, ...]]:
    candidates = {
        "before_calculation": ("guide",),
        "after_result": related_endpoints[:1],
        "adjacent_tools": related_endpoints[1:],
        "official_sources": ("references",),
    }
    seen = {endpoint}
    groups: dict[str, tuple[str, ...]] = {}
    for group_name, endpoints in candidates.items():
        unique_endpoints = []
        for related_endpoint in endpoints:
            if related_endpoint in seen:
                continue
            seen.add(related_endpoint)
            unique_endpoints.append(related_endpoint)
        groups[group_name] = tuple(unique_endpoints)
    return groups


def _page(
    endpoint: str,
    path: str,
    hub: str,
    title: str,
    search_intent: str,
    *,
    content_action: str = "strengthen",
    indexable: bool = True,
    priority: str = "supporting",
    related_endpoints: tuple[str, ...] = (),
    lastmod: str = "2026-06-22",
    locales: tuple[str, ...] | None = None,
    culture: str | None = None,
    locale_features: dict[str, dict[str, bool]] | None = None,
) -> dict[str, object]:
    return {
        "key": endpoint,
        "endpoint": endpoint,
        "route_values": {},
        "path": path,
        "hub": hub,
        "title": title,
        "search_intent": search_intent,
        "content_action": content_action,
        "indexable": indexable,
        "release_batch": "existing",
        "lastmod": lastmod,
        "priority": priority,
        "related_endpoints": related_endpoints,
        "related_link_groups": _related_link_groups(endpoint, related_endpoints),
        "supported_locales": locales if locales is not None else (ALL_LOCALES if endpoint in LOCALIZED_PAGE_SETTINGS else ('ko',)),
        "culture": culture or ('global' if endpoint in LOCALIZED_PAGE_SETTINGS else 'korean'),
        "locale_features": locale_features or {},
        "localization": LOCALIZED_PAGE_SETTINGS.get(endpoint),
    }


def _catalog_related_endpoints(item):
    siblings = [other for other in CALCULATORS if other['hub'] == item['hub'] and other['id'] != item['id']]
    if item['id'] >= 401:
        siblings.sort(key=lambda other: abs(other['id'] - item['id']))
    return tuple(other['key'] for other in siblings[:5])


STATIC_PAGE_REGISTRY = (
    *(_page(item['key'], '/' + item['slug'], item['hub'], item['title']['ko'],
            item.get('description', item['note'])['ko'],
            related_endpoints=_catalog_related_endpoints(item),
            lastmod=item['lastmod'], locales=item['locales'],
            culture='korean' if len(item['locales']) == 1 else 'global')
      for item in CALCULATORS),
    *(_page(key, '/' + key.replace('_', '-'), 'pay-work' if hub == 'finance' else hub, title, summary,
            related_endpoints=tuple(other for other, _, _, category, _, _ in PHOTO_TOOLS
                                    if other != key and category == hub),
            lastmod='2026-12-01')
      for key, title, summary, hub, _, _ in PHOTO_TOOLS),
    _page(
        "korean_holiday_calendar", "/korean-holiday-calendar", "anniversary",
        HOLIDAY_COPY["registry_title"], HOLIDAY_COPY["search_intent"],
        related_endpoints=("d_day", "days_between_dates", "world_time_converter"),
        lastmod="2026-11-01", locales=("ko",),
    ),
    _page(
        "index",
        "/",
        "core",
        "오늘 기준 생활 나이 캘린더",
        "나이와 생활 기준 계산 도구 전체 탐색",
        content_action="keep",
        priority="core",
        related_endpoints=("age", "school_grade_calculator", "baby_months", "dog"),
    ),
    _page(
        "age",
        "/age",
        "age",
        "만나이 계산기",
        "생년월일 기준 현재 만나이 계산",
        priority="core",
        related_endpoints=(
            "birth_year_age_table",
            "annual_age_calculator",
            "birthday_dday_calculator",
        ),
        lastmod="2026-08-13",
    ),
    _page(
        "about",
        "/about",
        "core",
        "콘텐츠 운영 원칙",
        "AgeCalc 콘텐츠 작성과 검수 원칙 확인",
        content_action="keep",
        related_endpoints=("references", "contact", "privacy"),
        lastmod="2026-08-16",
    ),
    _page(
        "contact",
        "/contact",
        "core",
        "문의 및 운영자 안내",
        "AgeCalc 운영자와 오류 수정 문의 방법 확인",
        content_action="keep",
        related_endpoints=("about", "references", "privacy"),
    ),
    _page(
        "references",
        "/references",
        "core",
        "계산 기준과 참고 자료",
        "AgeCalc 계산 공식과 참고 출처 확인",
        content_action="strengthen",
        priority="core",
        related_endpoints=("about", "guide", "faq"),
    ),
    _page(
        "birth_year_age_table",
        "/birth-year-age-table",
        "age",
        "출생연도별 나이표",
        "몇년생 몇살인지 출생연도별 만나이와 연나이 확인",
        priority="core",
        related_endpoints=("age", "annual_age_calculator", "birth_year_zodiac_table"),
        lastmod="2026-10-15",
    ),
    _page(
        "school_grade_calculator",
        "/school-grade-calculator",
        "education",
        "학년 계산기",
        "출생연도 기준 현재 학년과 초·중·고 입학 시점 확인",
        priority="core",
        related_endpoints=("grade_birth_year_table", "college_entry_year_calculator"),
        lastmod="2026-10-15",
    ),
    _page(
        "school_entry_year_table",
        "/school-entry-year-table",
        "education",
        "출생연도별 입학년도",
        "출생연도 기준 초·중·고 입학년도 확인",
        content_action="merge",
        indexable=False,
        priority="core",
        related_endpoints=("school_grade_calculator",),
        lastmod="2026-08-13",
    ),
    _page(
        "age_gap_calculator",
        "/age-gap-calculator",
        "age",
        "나이 차이 계산기",
        "두 출생연도의 나이 차이와 만나이 범위 비교",
        related_endpoints=("parent_child", "age", "birth_year_age_table"),
        lastmod="2026-08-16",
    ),
    _page(
        "hundred_day_calculator",
        "/100-day-calculator",
        "anniversary",
        "100일 계산기",
        "시작일 기준 백일째 날짜 계산",
        priority="core",
        related_endpoints=("d_day", "baby_months", "birthday_dday_calculator"),
        lastmod="2026-08-13",
    ),
    _page(
        "baby_months_table",
        "/baby-months-table",
        "age",
        "개월수 계산표",
        "생후 개월 수별 연령 환산표 확인",
        related_endpoints=("baby_months", "hundred_day_calculator", "school_grade_calculator"),
    ),
    _page(
        "annual_age_calculator",
        "/annual-age-calculator",
        "age",
        "연나이 계산기",
        "출생연도만으로 올해 연나이 계산",
        related_endpoints=("age", "age_comparison_table", "birth_year_age_table"),
        lastmod="2026-08-13",
    ),
    _page(
        "age_comparison_table",
        "/age-comparison-table",
        "age",
        "만나이·연나이 비교표",
        "만나이 연나이 한국식 나이 차이 비교",
        related_endpoints=("age", "annual_age_calculator", "korean_age_guide"),
    ),
    _page(
        "grade_age_table",
        "/grade-age-table",
        "education",
        "학년별 나이표",
        "중1·중3·고1·고3 등 학년별 일반 나이 확인",
        content_action="merge",
        indexable=False,
        related_endpoints=("grade_birth_year_table",),
        lastmod="2026-08-13",
    ),
    _page(
        "pet_age_table",
        "/pet-age-table",
        "pets",
        "반려동물 나이표",
        "강아지와 고양이 나이 사람 나이 환산표 확인",
        priority="core",
        related_endpoints=("dog", "cat", "pet_months_table"),
    ),
    _page(
        "korean_age_guide",
        "/korean-age-guide",
        "age",
        "한국나이 기준 정리",
        "만나이 통일 이후 한국 나이 사용 기준 확인",
        related_endpoints=("age", "annual_age_calculator", "age_comparison_table"),
    ),
    _page(
        "pet_months_table",
        "/pet-months-table",
        "pets",
        "반려동물 월령표",
        "강아지 고양이 생후 월령별 사람 나이 환산",
        related_endpoints=("pet_age_table", "dog", "cat"),
    ),
    _page(
        "grade_birth_year_table",
        "/grade-birth-year-table",
        "education",
        "학년별 나이 계산기",
        "학년별 일반 출생연도와 연나이·만나이 범위 확인",
        related_endpoints=("school_grade_calculator", "college_entry_year_calculator"),
        lastmod="2026-10-15",
    ),
    _page(
        "birth_year_zodiac_table",
        "/birth-year-zodiac-table",
        "age",
        "연도별 띠표",
        "출생연도로 띠와 같은 띠 연도 확인",
        related_endpoints=("birth_year_age_table", "age", "annual_age_calculator"),
        lastmod="2026-08-13",
    ),
    _page(
        "college_entry_year_calculator",
        "/college-entry-year-calculator",
        "education",
        "학번 계산기",
        "대학 학번 기준 출생연도와 현재 나이 확인",
        related_endpoints=("school_grade_calculator", "grade_birth_year_table", "parent_child"),
        lastmod="2026-10-15",
    ),
    _page(
        "birthday_dday_calculator",
        "/birthday-dday-calculator",
        "anniversary",
        "생일 D-day 계산기",
        "다음 생일까지 남은 날짜 계산",
        priority="core",
        related_endpoints=("hundred_day_calculator", "baby_months", "lunar_birthday"),
        lastmod="2026-08-13",
    ),
    _page(
        "privacy",
        "/privacy",
        "core",
        "개인정보처리방침",
        "AgeCalc 개인정보와 쿠키 처리 방식 확인",
        content_action="keep",
        related_endpoints=("terms", "contact", "about"),
    ),
    _page(
        "terms",
        "/terms",
        "core",
        "이용약관",
        "AgeCalc 서비스 이용 조건과 책임 범위 확인",
        content_action="keep",
        related_endpoints=("privacy", "contact", "about"),
    ),
    _page(
        "guide",
        "/guide",
        "guides",
        "나이 계산 가이드",
        "나이 학년 기념일 계산 기준 가이드 탐색",
        priority="core",
        related_endpoints=("age", "faq", "references"),
    ),
    _page(
        "faq",
        "/faq",
        "guides",
        "자주 묻는 질문",
        "나이 계산 기준과 예외 질문 확인",
        content_action="keep",
        related_endpoints=("guide", "references", "age"),
    ),
    _page(
        "dog",
        "/dog",
        "pets",
        "강아지 나이 계산기",
        "강아지 실제 나이를 사람 나이로 환산",
        priority="core",
        related_endpoints=("pet_age_table", "pet_months_table", "cat"),
    ),
    _page(
        "cat",
        "/cat",
        "pets",
        "고양이 나이 계산기",
        "고양이 실제 나이를 사람 나이로 환산",
        priority="core",
        related_endpoints=("pet_age_table", "pet_months_table", "dog"),
    ),
    _page(
        "baby_months",
        "/baby-months",
        "age",
        "아이 개월 수 계산기",
        "출생일 기준 현재 아이 월령 계산",
        priority="core",
        related_endpoints=("parent_child", "school_grade_calculator"),
        lastmod="2026-08-15",
    ),
    _page(
        "time_duration_calculator",
        "/time-duration-calculator",
        "anniversary",
        "시간 차이·하루 근무시간 계산기",
        "하루 순근무시간과 목표 순근무시간에 맞춘 퇴근 시각 계산",
        related_endpoints=("days_between_dates", "date_add_subtract"),
        lastmod="2026-11-30",
    ),
    _page(
        "weekly_work_hours_calculator",
        "/weekly-work-hours-calculator",
        "anniversary",
        "주간 근무시간 계산기 · 합계·CSV·인쇄",
        "요일별 시간 합계와 CSV 다운로드·인쇄",
        related_endpoints=("time_duration_calculator", "days_between_dates"),
        lastmod="2026-10-27",
        locales=("ko",),
    ),
    _page(
        "study_plan_calculator", "/study-plan-calculator", "education", "시험일까지 하루 공부량 계산기",
        "남은 문제·쪽·강의 수를 공부할 날짜별로 배분",
        related_endpoints=('d_day', 'lecture_time_calculator'),
        lastmod="2026-11-30", locales=("ko",),
    ),
    _page(
        "lecture_time_calculator", "/lecture-time-calculator", "education", "인강 배속·완강 시간 계산기",
        "강의 재생 시간과 휴식 시간을 더해 완강 시각 계산",
        related_endpoints=('study_plan_calculator', 'time_duration_calculator'),
        lastmod="2026-11-30", locales=("ko",),
    ),
    _page(
        "meeting_planner", "/meeting-planner", "anniversary", "해외 회의 가능한 시간 찾기",
        "도시별 가능한 시간과 회의 길이로 겹치는 시간대 찾기",
        related_endpoints=('world_time_converter', 'time_duration_calculator'),
        lastmod="2026-11-30", locales=("ko",),
    ),
    _page(
        "wedding_anniversary_calendar", "/wedding-anniversary-calendar", "anniversary", "결혼기념일 달력",
        "다음 결혼기념일과 주요 주년 날짜 확인",
        related_endpoints=('hundred_day_calculator', 'birthday_dday_calculator'),
        lastmod="2026-11-30", locales=("ko",),
    ),
    _page(
        "pet_anniversary_calendar", "/pet-anniversary-calendar", "pets", "반려동물 생일·입양기념일 달력",
        "반려동물의 다음 생일과 입양 기념일 계산",
        related_endpoints=('dog', 'cat'),
        lastmod="2026-11-30", locales=("ko",),
    ),
    _page(
        "presentation_timer_planner", "/presentation-timer-planner", "education", "발표 시간 배분표",
        "질의응답을 제외한 슬라이드별 발표 시간과 누적 마감 시간 계산",
        related_endpoints=('lecture_time_calculator', 'study_plan_calculator'),
        lastmod="2026-11-30", locales=("ko",),
    ),
    _page(
        "running_pace_calculator", "/running-pace-calculator", "anniversary", "러닝 목표 기록·구간 페이스표",
        "목표 완주 시간으로 km당 페이스와 누적 구간 기록 계산",
        related_endpoints=('time_duration_calculator',),
        lastmod="2026-11-30", locales=("ko",),
    ),
    _page(
        "deposit_interest_calculator", "/deposit-interest-calculator", "finance", "예금·적금 이자 계산기",
        "같은 금리와 기간으로 목돈 예금과 월 납입 적금의 원금, 이자, 만기 수령액을 비교하세요.", related_endpoints=("savings_goal_calculator",),
        lastmod="2026-11-30",
    ),
    _page(
        "percentage_calculator", "/percentage-calculator", "math", "퍼센트·할인율 계산기",
        "할인가, 할인 전 가격, 증감률, 비중, 전체의 일부를 질문별로 계산하세요.", related_endpoints=("deposit_interest_calculator",),
        lastmod="2026-11-30",
    ),
    _page(
        "hourly_pay_calculator", "/hourly-pay-calculator", "pay-work", "시급·기본급 계산기",
        "휴게를 뺀 근무시간과 시급으로 기본급을 구하고 수당과 공제를 각각 반영하세요.", related_endpoints=("weekly_work_hours_calculator",),
        lastmod="2026-11-30",
    ),
    _page(
        "savings_goal_calculator", "/savings-goal-calculator", "finance", "목표 저축액 계산기",
        "현재 모은 돈과 목표 날짜로 남은 납입 횟수와 매달 모을 금액을 확인하세요.", related_endpoints=("deposit_interest_calculator",),
        lastmod="2026-11-30",
    ),
    _page(
        "shift_calendar", "/shift-calendar", "anniversary", "교대근무 달력",
        "반복 근무 순서로 원하는 날짜의 근무 유형과 월별 교대표 확인",
        related_endpoints=("weekly_work_hours_calculator", "time_duration_calculator"),
        lastmod="2026-11-30", locales=("ko",),
    ),
    _page(
        "world_time_converter", "/world-time-converter", "anniversary",
        '세계 시간 변환기',
        'UTC 또는 고정 UTC+09:00 기준으로 서울·도쿄·상하이·콜카타·런던·뉴욕의 날짜와 시각을 비교합니다. 2020~2030년 입력을 지원합니다.',
        related_endpoints=("time_duration_calculator", "weekly_work_hours_calculator", "days_between_dates"),
        lastmod="2026-10-30", locales=("ko",),
    ),
    _page(
        "days_between_dates",
        "/days-between-dates",
        "anniversary",
        "두 날짜 사이 일수 계산기",
        "시작일과 종료일 사이의 일수 및 주 수 계산",
        priority="core",
        related_endpoints=("d_day", "hundred_day_calculator", "birthday_dday_calculator", "time_duration_calculator"),
        lastmod="2026-09-10",
    ),
    _page(
        "date_add_subtract",
        "/date-add-subtract-calculator",
        "anniversary",
        "날짜 더하기·빼기 계산기",
        "시작 날짜에 일·주·개월·연수를 더하거나 빼서 도착 날짜와 요일, 실제로 이동한 달력 일수 확인",
        priority="core",
        related_endpoints=("days_between_dates", "d_day", "hundred_day_calculator", "time_duration_calculator"),
        lastmod="2026-09-10",
    ),
    _page(
        "lunar_birthday", "/lunar-birthday-calculator", "anniversary",
        "음력 생일 계산기", "올해와 앞으로의 음력 생일을 양력 날짜로 계산",
        priority="core", related_endpoints=("birthday_dday_calculator", "age", "d_day"),
        lastmod="2026-09-15", locales=("ko",), culture="korean",
    ),
    _page(
        "business_days", "/ja/business-days-calculator", "anniversary",
        "営業日・dias úteis 계산기", "국가 공휴일과 주말을 제외한 영업일 계산",
        priority="core", related_endpoints=("days_between_dates", "date_add_subtract", "d_day"),
        lastmod="2026-09-15", locales=("ja", "pt-BR"), culture="regional",
    ),
    _page(
        "school_year", "/ja/school-year-calculator", "education",
        "入学・卒業年度計算", "生年月日から入学年と卒業年を計算",
        priority="core", related_endpoints=("age", "business_days", "japanese_era"),
        lastmod="2026-09-15", locales=("ja",), culture="japanese",
    ),
    _page(
        "birth_date_range", "/en/date-of-birth-calculator", "age",
        "Date of birth range calculator", "기준일의 완료 나이로 가능한 출생일 범위 계산",
        priority="core", related_endpoints=("age", "days_between_dates", "age_gap_calculator"),
        lastmod="2026-09-15", locales=("en", "pt-BR"), culture="regional",
    ),
    _page(
        "japanese_era", "/ja/japanese-era-converter", "anniversary",
        "和暦・西暦変換", "明治以降の和暦と西暦の日付を相互変換",
        priority="core", related_endpoints=("school_year", "age", "date_add_subtract"),
        lastmod="2026-09-15", locales=("ja",), culture="japanese",
    ),
    _page(
        "d_day",
        "/d-day",
        "anniversary",
        "기념일 계산기",
        "특정 날짜까지 남은 일수와 지난 일수 계산",
        priority="core",
        related_endpoints=("hundred_day_calculator", "birthday_dday_calculator", "baby_months"),
        lastmod="2026-11-30",
    ),
    _page(
        "parent_child",
        "/parent-child",
        "age",
        "부모·자녀 나이 관계 계산기",
        "부모와 자녀의 나이 차이와 주요 생애 시점 계산",
        priority="core",
        related_endpoints=("age_gap_calculator", "baby_months", "school_grade_calculator"),
    ),
    _page(
        "blog_list",
        "/blog",
        "guides",
        "AgeCalc 블로그",
        "나이 건강 생활 기준 편집 글 탐색",
        content_action="keep",
        priority="supporting",
        related_endpoints=("guide", "references", "age"),
    ),
)


def _guide_page(page: dict[str, object]) -> dict[str, object]:
    category_to_hub = {
        "age": "age",
        "school": "education",
        "anniversary": "anniversary",
        "pet": "pets",
        "family": "age",
    }
    slug = str(page["slug"])
    related_endpoints = tuple(endpoint for endpoint, _label in page["related_links"])
    return {
        "key": f"guide:{slug}",
        "endpoint": "guide_detail",
        "route_values": {"slug": slug},
        "path": f"/guides/{slug}",
        "hub": category_to_hub[str(page["category"])],
        "title": str(page["title"]),
        "search_intent": f"{page['title']}에 대한 계산 기준과 예외 확인",
        "content_action": str(page["content_action"]),
        "indexable": bool(page["indexable"]),
        "release_batch": "existing",
        "lastmod": "2026-06-22",
        "priority": "supporting",
        "related_endpoints": related_endpoints,
        "related_link_groups": _related_link_groups("guide_detail", related_endpoints),
    }


GUIDE_PAGE_REGISTRY = tuple(_guide_page(page) for page in GUIDE_PAGES)
CATALOG_HUB_LASTMOD = {}
CATALOG_500_HUBS = {entry["hub"] for entry in CALCULATORS if entry["id"] >= 401}
for item in CALCULATORS:
    CATALOG_HUB_LASTMOD[item["hub"]] = max(item["lastmod"], CATALOG_HUB_LASTMOD.get(item["hub"], CATALOG_LASTMOD))
HUB_PAGE_REGISTRY = tuple(
    {
        "key": f"hub:{hub['key']}",
        "endpoint": "life_hub",
        "route_values": {"hub_slug": hub["slug"]},
        "path": hub["path"],
        "hub": hub["key"],
        "title": hub["title"],
        "search_intent": f"{hub['title']} 관련 계산기와 기준 탐색",
        "content_action": "keep",
        "indexable": hub["key"] != "new-calculators",
        "release_batch": "foundation",
        **({"supported_locales": ("ko", *LOCALIZED_HUB_LOCALES[hub["key"]]), "localization": {
            "slug": hub["slug"] + "/", "template": "partials/new-calculators.html", "lastmod": CATALOG_HUB_LASTMOD[hub["key"]] if hub["key"] in CATALOG_500_HUBS else "2026-12-01" if hub["key"] in {"finance", "health-family", "daily-tools"} else "2026-11-30",
        }} if hub["key"] in LOCALIZED_HUB_LOCALES else {}),
        "lastmod": CATALOG_HUB_LASTMOD.get(hub["key"]) or ("2026-12-01" if hub["key"] in {"finance", "tax", "health-family", "daily-tools"} else "2026-11-30" if hub["key"] in {"finance", "math", "new-calculators", "work-time", "sports"} else "2026-06-22"),
        "priority": "core",
        "related_endpoints": tuple(link["endpoint"] for link in hub["primary_links"]),
        "related_link_groups": _related_link_groups(
            "life_hub",
            tuple(link["endpoint"] for link in hub["primary_links"]),
        ),
    }
    for hub in HUB_PAGES
)
PUBLIC_PAGE_REGISTRY = STATIC_PAGE_REGISTRY + HUB_PAGE_REGISTRY + GUIDE_PAGE_REGISTRY


def validate_page_registry() -> tuple[str, ...]:
    errors: list[str] = []

    for page in PUBLIC_PAGE_REGISTRY:
        missing = REQUIRED_PAGE_FIELDS.difference(page)
        if missing:
            errors.append(f"{page.get('key', '<unknown>')}: missing {sorted(missing)}")
        if page.get("content_action") not in CONTENT_ACTIONS:
            errors.append(f"{page.get('key', '<unknown>')}: invalid content_action")

    for field in ("key", "path", "search_intent"):
        values = [str(page[field]) for page in PUBLIC_PAGE_REGISTRY]
        duplicates = sorted({value for value in values if values.count(value) > 1})
        if duplicates:
            errors.append(f"duplicate {field}: {duplicates}")

    return tuple(errors)


def find_page(endpoint: str | None, route_values: dict[str, object] | None = None) -> dict[str, object] | None:
    if not endpoint:
        return None

    route_values = route_values or {}
    for page in PUBLIC_PAGE_REGISTRY:
        if page["endpoint"] != endpoint:
            continue
        expected_values = dict(page["route_values"])
        if all(route_values.get(key) == value for key, value in expected_values.items()):
            return page
    return None


def contextual_links_for(
    page: dict[str, object] | None,
    *,
    recommended_endpoints: tuple[str, ...] = (),
) -> dict[str, object] | None:
    if not page:
        return None

    registry_by_endpoint = {
        str(candidate["endpoint"]): candidate
        for candidate in PUBLIC_PAGE_REGISTRY
        if candidate["endpoint"] != "guide_detail"
    }

    hub_page = next(
        (
            candidate
            for candidate in HUB_PAGE_REGISTRY
            if candidate["hub"] == page["hub"] and candidate["key"] != page["key"]
        ),
        None,
    )
    if hub_page is None:
        related_hub_candidate = next(
            (
                registry_by_endpoint[str(endpoint)]
                for endpoint in page.get("related_endpoints", ())
                if str(endpoint) in registry_by_endpoint
                and registry_by_endpoint[str(endpoint)].get("hub") in HUB_PAGE_BY_KEY
            ),
            None,
        )
        hub_key = (
            str(related_hub_candidate["hub"])
            if related_hub_candidate
            else "age"
        )
        hub_page = next(
            candidate for candidate in HUB_PAGE_REGISTRY if candidate["hub"] == hub_key
        )

    groups = {
        group_name: list(endpoints)
        for group_name, endpoints in dict(page["related_link_groups"]).items()
    }
    if recommended_endpoints:
        groups["after_result"] = list(recommended_endpoints) + groups["after_result"]

    seen_paths = {str(page["path"]), str(hub_page["path"])}
    resolved_groups: dict[str, tuple[dict[str, str], ...]] = {}
    for group_name in (
        "before_calculation",
        "after_result",
        "adjacent_tools",
        "official_sources",
    ):
        links = []
        for endpoint in groups.get(group_name, ()):
            candidate = registry_by_endpoint.get(str(endpoint))
            if candidate is None:
                continue
            path = str(candidate["path"])
            if path in seen_paths:
                continue
            seen_paths.add(path)
            links.append(
                {
                    "endpoint": str(candidate["endpoint"]),
                    "path": path,
                    "label": str(candidate["title"]),
                    "summary": str(candidate["search_intent"]),
                }
            )
        resolved_groups[group_name] = tuple(links)

    return {
        "hub": {
            "path": str(hub_page["path"]),
            "label": str(hub_page["title"]),
        },
        "groups": resolved_groups,
    }


def indexable_static_pages(*, blog_public_indexable: bool) -> tuple[dict[str, object], ...]:
    static_pages = tuple(
        page
        for page in STATIC_PAGE_REGISTRY
        if page["indexable"] and (page["endpoint"] != "blog_list" or blog_public_indexable)
    )
    return static_pages + tuple(page for page in HUB_PAGE_REGISTRY if page["indexable"])


def indexable_guide_pages() -> tuple[dict[str, object], ...]:
    return tuple(page for page in GUIDE_PAGE_REGISTRY if page["indexable"])


SITEMAP_GROUPS = (
    "core",
    "age",
    "education",
    "anniversary",
    "pets",
    "finance",
    "math",
    "work-time",
    "sports",
    "tax",
    "health-family",
    "daily-tools",
    *NEW_HUB_TITLES,
    "guides",
)


def indexable_pages_for_sitemap(
    group: str,
    *,
    blog_public_indexable: bool,
    include_hubs: bool = True,
) -> tuple[dict[str, object], ...]:
    if group not in SITEMAP_GROUPS:
        return ()

    if group == "core":
        return tuple(
            page
            for page in STATIC_PAGE_REGISTRY
            if page["indexable"]
            and page["release_batch"] in PUBLIC_RELEASE_BATCHES
            and page["hub"] == "core"
        )

    if group == "guides":
        static_guides = tuple(
            page
            for page in STATIC_PAGE_REGISTRY
            if page["indexable"]
            and page["release_batch"] in PUBLIC_RELEASE_BATCHES
            and page["hub"] == "guides"
            and (page["endpoint"] != "blog_list" or blog_public_indexable)
        )
        return static_guides + indexable_guide_pages()

    static_pages = tuple(
        page
        for page in STATIC_PAGE_REGISTRY
        if page["indexable"]
        and page["release_batch"] in PUBLIC_RELEASE_BATCHES
        and page["hub"] == group
    )
    hub_pages = tuple(
        page
        for page in HUB_PAGE_REGISTRY
        if include_hubs
        and page["indexable"]
        and page["release_batch"] in PUBLIC_RELEASE_BATCHES
        and page["hub"] == group
    )
    return hub_pages + static_pages


PUBLIC_SITEMAP_ENDPOINTS = tuple(
    page["endpoint"]
    for page in STATIC_PAGE_REGISTRY
    if page["indexable"] and "ko" in page.get("supported_locales", ("ko",))
)
