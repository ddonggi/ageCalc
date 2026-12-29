"""Curated Korean discovery, intersected with the registry's release policy."""
from urllib.parse import urlsplit
from content.calculator_catalog import CALCULATORS, HUB_CATALOG_TITLES, NEW_HUB_TITLES
from content.korean_holiday_copy import HOLIDAY_COPY
from content.page_registry import PUBLIC_RELEASE_BATCHES, STATIC_PAGE_REGISTRY

from content.photo_tools import PHOTO_TOOLS

TOOL_FINDER_GROUPS = (
    {'id': 'age', 'label': '나이'},
    {'id': 'school', 'label': HUB_CATALOG_TITLES['education']['ko']},
    {'id': 'anniversary', 'label': '기념일·날짜'},
    {'id': 'work_time', 'label': '근무·시간'},
    {'id': 'finance', 'label': '금융·투자'},
    {'id': 'math', 'label': '수학·단위 변환'},
    {'id': 'pets', 'label': HUB_CATALOG_TITLES['pets']['ko']},
    {'id': 'sports', 'label': HUB_CATALOG_TITLES['sports']['ko']},
    {'id': 'tax', 'label': HUB_CATALOG_TITLES['tax']['ko']},
    {'id': 'health-family', 'label': HUB_CATALOG_TITLES['health-family']['ko']},
    {'id': 'daily-tools', 'label': '쇼핑·생활비'},
    *({'id': key, 'label': labels['ko']} for key, labels in NEW_HUB_TITLES.items()),
)
# Only curation lives here. Titles, canonical paths and summaries remain registry-owned.
CURATION = (
    ('age', 'age', ('만나이', '만 나이')),
    ('annual_age_calculator', 'age', ('연도별 나이',)),
    ('age_gap_calculator', 'age', ('나이 차이',)),
    ('age_comparison_table', 'age', ('나이 비교',)),
    ('birth_year_age_table', 'age', ('출생연도', '몇년생', '몇 년생', '몇살', '몇 살', '나이표')),
    ('birth_year_zodiac_table', 'age', ('띠',)),
    ('baby_months', 'age', ('아기 월령',)),
    ('baby_months_table', 'age', ('개월 수',)),
    ('parent_child', 'age', ('부모 자녀',)),
    ('school_grade_calculator', 'school', ('학년', '초등학교 입학', '초등 입학', '중학교 입학', '고등학교 입학', '취학')),
    ('college_entry_year_calculator', 'school', ('대학 학번',)),
    ('grade_birth_year_table', 'school', ('학년별 출생연도', '초1', '초2', '초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '초등학교', '중학교', '고등학교')),
    ('d_day', 'anniversary', (
        '디데이', '수능', '시험일', '수능디데이', '수능100일',
        '수능 성적 통지일', '수능 성적 발표일', '수능 성적표 발표일',
    )),
    ('birthday_dday_calculator', 'anniversary', ('생일',)),
    ('hundred_day_calculator', 'anniversary', ('백일', '100일', '첫돌', '천일', '1000일')),
    ('dog', 'pets', ('강아지',)),
    ('cat', 'pets', ('고양이',)),
    ('pet_age_table', 'pets', ('반려동물',)),
    ('pet_months_table', 'pets', ('반려동물',)),
    ('days_between_dates', 'anniversary', ('날짜 차이', '기간', '근속기간', '재직기간', '입사일')),
    ('date_add_subtract', 'anniversary', ('날짜 더하기', '날짜 빼기', 'ISO 주차', '연간 진행률')),
    ('time_duration_calculator', 'work_time', (
        '휴게시간', '익일', '근무시간', '점심시간 제외', '출퇴근', '일한 시간',
        '퇴근 시각', '퇴근 시간', '퇴근 계산기',
    )),
    ('lunar_birthday', 'anniversary', ('음력 생일',)),
    ('weekly_work_hours_calculator', 'work_time', ('주간 근무시간', '주간 시간', '근무표')),
    ('world_time_converter', 'work_time', ('세계시간', '시차', '회의시간', 'UTC')),
    ('korean_holiday_calendar', 'anniversary', tuple(HOLIDAY_COPY['finder_aliases'])),
    ('shift_calendar', 'work_time', ('교대근무', '교대 근무표', '교대표', '주주야야휴휴')),
    ('study_plan_calculator', 'school', ('공부 계획', '하루 공부량', '시험 계획표')),
    ('lecture_time_calculator', 'school', ('인강 배속', '완강 시간', '강의 시간')),
    ('meeting_planner', 'work_time', ('회의 플래너', '해외 회의', '겹치는 시간')),
    ('wedding_anniversary_calendar', 'anniversary', ('결혼기념일', '결혼 주년', '결혼 몇 주년')),
    ('pet_anniversary_calendar', 'pets', ('입양기념일', '반려동물 생일', '입양일')),
    ('presentation_timer_planner', 'school', ('발표 시간', '슬라이드 시간', '발표 연습')),
    ('running_pace_calculator', 'sports', ('러닝 페이스', '마라톤', '달리기', '페이스표')),
    ('deposit_interest_calculator', 'finance', ('은행 이자', '정기예금', '적금 만기')),
    ('percentage_calculator', 'math', ('퍼센트', '할인 역산', '증가율')),
    ('hourly_pay_calculator', 'pay-work', ('주급', '알바 급여', '기본급')),
    ('savings_goal_calculator', 'finance', ('목돈 마련', '저축 계획', '월 저축액')),
    *((key, 'pay-work' if category == 'finance' else category, aliases)
      for key, _, _, category, _, aliases in PHOTO_TOOLS),
    *((item['key'], 'school' if item['hub'] == 'education' else item['hub'], tuple(item.get('aliases', ()))) for item in CALCULATORS),
)


def build_tool_finder_items(*, pages=None, registered_paths=None):
    """Fail closed on corrupt curation; unpublished candidates simply disappear.

    registered_paths is the application's endpoint -> actual canonical route map.
    Keeping it injectable allows policy checks without importing Flask or a DB.
    """
    pages = STATIC_PAGE_REGISTRY if pages is None else pages
    by_endpoint = {}
    for page in pages:
        endpoint = str(page['endpoint'])
        if endpoint in by_endpoint:
            raise ValueError('Duplicate registry endpoint')
        by_endpoint[endpoint] = page
    results, seen = [], set()
    for order, (endpoint, group, aliases) in enumerate(CURATION):
        if endpoint not in by_endpoint:
            raise ValueError('Unknown tool finder endpoint')
        page = by_endpoint[endpoint]
        if (not page['indexable'] or page['release_batch'] not in PUBLIC_RELEASE_BATCHES
                or 'ko' not in page.get('supported_locales', ('ko',))):
            continue
        path = str(page['path'])
        parsed = urlsplit(path)
        if (not path.startswith('/') or path.startswith('//') or parsed.scheme or parsed.netloc
                or parsed.query or parsed.fragment or '#' in path or '?' in path
                or any(ch.isspace() or ord(ch) < 32 for ch in path)
                or path.startswith(('/blog/', '/admin', '/auth'))):
            raise ValueError('Unsafe tool finder path')
        if path in seen:
            raise ValueError('Duplicate tool finder path')
        if registered_paths is not None and registered_paths.get(endpoint) != path:
            raise ValueError('Unregistered canonical tool finder path')
        seen.add(path)
        results.append({'endpoint': endpoint, 'path': path, 'title': str(page['title']),
                        'summary': str(page['search_intent']), 'group': group,
                        'aliases': aliases, 'order': order})
    return tuple(results)
