"""Official exam dates and their review deadlines."""
from collections.abc import Mapping
from datetime import date, timedelta
import re
from types import MappingProxyType
from urllib.parse import urlsplit


EXAM_SCHEDULES = (
    MappingProxyType({
        'id': 'csat-academic-2027',
        'kind': 'csat',
        'academic_year': 2027,
        'execution_year': 2026,
        'exam_date': '2026-11-19',
        'score_notice_date': '2026-12-11',
        'score_notice_source_url': 'https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=294&boardSeq=106592&lev=0',
        'label': '2027학년도 수능 (2026년 시행)',
        'source_institution': '교육부',
        'source_url': 'https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=294&boardSeq=100526&lev=0&m=020402&s=moe',
        'source_title': '2027학년도 대학수학능력시험은 2026년 11월 19일(목)에 시행됩니다',
        'published_on': '2024-08-16',
        'verified_on': '2026-10-31',
        'review_due': '2026-11-12',
        'enabled': True,
    }),
    MappingProxyType({
        'id': 'csat-academic-2028',
        'kind': 'csat',
        'academic_year': 2028,
        'execution_year': 2027,
        'exam_date': '2027-11-18',
        'score_notice_date': '2027-12-10',
        'label': '2028학년도 수능 (2027년 시행)',
        'source_institution': '교육부',
        'source_url': 'https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=294&boardSeq=103512&lev=0&m=020402&s=moe',
        'source_title': '2028학년도 대학수학능력시험은 2027년 11월 18일(목)에 시행됩니다',
        'published_on': '2025-06-01',
        'verified_on': '2026-10-31',
        'review_due': '2027-03-31',
        'enabled': True,
    }),
    MappingProxyType({
        'id': 'csat-academic-2029',
        'kind': 'csat',
        'academic_year': 2029,
        'execution_year': 2028,
        'exam_date': '2028-11-16',
        'score_notice_date': '2028-12-08',
        'label': '2029학년도 수능 (2028년 시행)',
        'source_institution': '교육부',
        'source_url': 'https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=294&boardSeq=106921&lev=0&m=020402&opType=N&s=moe&statusYN=W',
        'source_title': '2029학년도 대학수학능력시험은 2028년 11월 16일(목)에 시행됩니다',
        'published_on': '2026-08-18',
        'verified_on': '2026-11-29',
        'review_due': '2027-03-31',
        'enabled': True,
    }),
    MappingProxyType({
        'id': 'national-grade9-written-2027',
        'kind': 'national_grade9',
        'execution_year': 2027,
        'exam_date': '2027-03-27',
        'label': '2027년 국가직 9급 공채 필기시험',
        'source_institution': '인사혁신처',
        'source_url': 'https://www.mpm.go.kr/mpm/comm/noti/mpmNotice/?boardId=bbs_0000000000000205&cntId=1134&mode=view',
        'source_title': '2027년도 국가공무원 공개경쟁채용시험 등 일정 공고',
        'published_on': '2026-11-05',
        'verified_on': '2026-11-30',
        'review_due': '2027-01-10',
        'enabled': True,
    }),
)


def _iso_date(value):
    if not isinstance(value, str) or not re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}', value):
        raise ValueError('Schedule dates must use YYYY-MM-DD')
    return date.fromisoformat(value)


def _validate_source_url(url):
    if not isinstance(url, str):
        raise ValueError('Schedule source must be an HTTPS URL')
    try:
        source = urlsplit(url)
    except ValueError as exc:
        raise ValueError('Invalid schedule source URL') from exc
    if source.scheme != 'https' or not source.hostname or source.username or source.password:
        raise ValueError('Schedule source must be an HTTPS URL')


def validate_exam_schedules(records):
    """Reject malformed source records without changing them or reading the clock."""
    seen = set()
    for record in records:
        if not isinstance(record, Mapping):
            raise ValueError('Schedule must be a mapping')
        for field in ('id', 'label', 'source_institution', 'source_title', 'source_url'):
            if not isinstance(record.get(field), str) or not record[field].strip():
                raise ValueError(f'Missing schedule {field}')
        if record['id'] in seen:
            raise ValueError('Duplicate schedule id')
        seen.add(record['id'])
        if len(record['label']) > 40:
            raise ValueError('Schedule label exceeds the form limit')
        kind = record.get('kind')
        if kind not in ('csat', 'national_grade9'):
            raise ValueError('Invalid schedule kind')
        year_fields = ('execution_year', 'academic_year') if kind == 'csat' else ('execution_year',)
        if kind == 'national_grade9' and 'academic_year' in record:
            raise ValueError('Academic year is only applicable to CSAT schedules')
        for field in year_fields:
            if type(record.get(field)) is not int or not 1 <= record[field] <= 9999:
                raise ValueError(f'Invalid {field}')
        exam_date = _iso_date(record.get('exam_date'))
        if exam_date.year != record['execution_year']:
            raise ValueError('Execution year must match the exam date')
        if 'score_notice_date' in record:
            notice_date = _iso_date(record['score_notice_date'])
            if kind != 'csat' or notice_date <= exam_date or notice_date.year != exam_date.year:
                raise ValueError('Score notice must follow the CSAT in its execution year')
        if 'score_notice_source_url' in record:
            if 'score_notice_date' not in record:
                raise ValueError('Score notice source requires a notice date')
            _validate_source_url(record['score_notice_source_url'])
        for field in ('published_on', 'verified_on', 'review_due'):
            _iso_date(record.get(field))
        if type(record.get('enabled')) is not bool:
            raise ValueError('Schedule enabled must be a boolean')
        _validate_source_url(record['source_url'])


def build_exam_presets(today: date) -> list[dict]:
    """Project reviewed dates using the caller's single server-response date."""
    if type(today) is not date:
        raise ValueError('today must be a calendar date')
    validate_exam_schedules(EXAM_SCHEDULES)
    presets = []
    for record in EXAM_SCHEDULES:
        exam_date = _iso_date(record['exam_date'])
        if not record['enabled']:
            state = 'under_review'
        elif today > exam_date:
            state = 'ended'
        elif today > _iso_date(record['review_due']):
            state = 'needs_review'
        elif today == exam_date:
            state = 'today'
        else:
            state = 'upcoming'
        preset = dict(record)
        preset.update(
            d100_date=(exam_date - timedelta(days=100)).isoformat(),
            date_digits=exam_date.strftime('%Y%m%d'),
            state=state,
            can_fill=state in {'today', 'upcoming'},
        )
        presets.append(preset)
    return presets
