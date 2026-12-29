from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from content.blog.schema import build_article


def build_2000_article(year: int) -> dict[str, object]:
    age = year - 2000
    comparison_year = 2026 if year > 2026 else 2027
    comparison_age = comparison_year - 2000
    return build_article(
        slug="2000-birth-year-age",
        title=f"2000년생 나이 {year}년 기준 | 생일 전후·연나이·띠",
        h1=f"2000년생은 {year}년에 몇 살일까",
        summary=f"2000년생은 {year}년 생일 전 만 {age - 1}세, 생일부터 만 {age}세입니다. 연나이 {age}세와 용띠 기준도 확인하세요.",
        category="birth-year",
        tags=("2000년생", "출생연도", "띠"),
        primary_cta={"label": "출생년도별 나이표", "path": "/birth-year-age-table"},
        secondary_cta={"label": "출생연도 띠 표", "path": "/birth-year-zodiac-table"},
        direct_answer_title=f"2000년생은 {year}년 생일 전 만 {age - 1}세, 생일 당일부터 만 {age}세입니다",
        direct_answer_paragraphs=[
            f"{year}년에서 2000년을 빼면 {age}이지만, 만나이는 생일이 아직 오지 않았다면 한 살을 빼므로 만 {age - 1}세입니다. 생일 당일을 포함해 생일이 지난 뒤에는 만 {age}세가 됩니다.",
            f"연나이는 생일과 관계없이 {age}세입니다. 한국식 세는나이 표현으로는 {age + 1}세라고 말할 수 있지만 공식 나이 또는 특정 제도의 대상 여부와 같은 뜻은 아닙니다.",
            "2000년은 일반적인 12지 기준으로 용띠에 해당합니다. 다만 음력 설이나 입춘을 기준으로 해석하는 관습이 섞일 수 있으므로 1~2월 출생자의 사주식 띠 판단과 단순 출생연도 표를 구분합니다.",
        ],
        audience_items=[
            "2000년생 본인이나 가족의 현재 나이를 확인하는 사람",
            "프로필에서 만나이와 연나이를 정확히 구분하려는 사람",
            "나이와 띠를 함께 보되 음력 기준 혼동을 피하려는 사람",
        ],
        example_cards=[
            {"label": "사례 1", "title": "10월 2일생의 생일 전", "description": f"{year}년 7월 22일에는 아직 생일 전이므로 만 {age - 1}세입니다."},
            {"label": "사례 2", "title": "3월 1일생의 생일 후", "description": f"{year}년 7월 22일에는 생일이 지났으므로 만 {age}세입니다."},
            {"label": "사례 3", "title": "생일을 모를 때", "description": f"2000년생이라는 정보만 있으면 만 {age - 1}~{age}세 범위로 답하는 것이 정확합니다."},
        ],
        comparison_rows=[
            {"label": f"{year}년 만나이", "standard": f"생일 전 {age - 1}세·생일 당일부터 {age}세", "exception": "정확한 기준일과 생일 필요"},
            {"label": f"{year}년 연나이", "standard": f"{age}세", "exception": "개별 제도 적용 여부 별도 확인"},
            {
                "label": f"{comparison_year}년 만나이",
                "standard": f"생일 전 {comparison_age - 1}세·생일 당일부터 {comparison_age}세",
                "exception": f"연나이 {comparison_age}세",
            },
            {"label": "띠", "standard": "용띠", "exception": "음력·입춘식 해석과 구분"},
        ],
        content_sections=[
            {
                "heading": "생일 전후로 만나이가 달라집니다",
                "paragraphs": [
                    f"기준일이 {year}년이라도 2000년생 모두가 같은 만나이는 아닙니다. 기준일의 월일이 출생 월일보다 앞서면 아직 생일 전이고, 같거나 뒤라면 생일이 지난 것으로 계산합니다.",
                    "출생연도 표는 빠른 범위를 보여 주는 도구입니다. 계약, 지원 신청, 연령 제한처럼 하루 차이가 중요한 상황에서는 생년월일 전체와 해당 기관의 기준일을 입력해 다시 확인해야 합니다.",
                ],
            },
            {
                "heading": f"연나이 {age}세와 만나이 {age}세는 뜻이 다릅니다",
                "paragraphs": [
                    f"2000년생의 {year}년 연나이는 {age}세로 고정됩니다. 계산이 간단해 출생연도별 통계나 일부 연령 기준에 사용되지만, 민법상 원칙적인 나이 표시와 자동으로 같은 것은 아닙니다.",
                    f"검색 결과에 ‘2000년생 {age}세’라고만 쓰여 있다면 어떤 나이 체계인지 먼저 확인합니다. 생일 전인 사람에게 만 {age}세라고 단정하면 한 살이 크게 표시되는 오류가 생깁니다.",
                ],
            },
            {
                "heading": "용띠 표시는 출생연도 기준의 간단한 안내입니다",
                "paragraphs": [
                    "AgeCalc 출생연도 띠 표는 연도와 12지의 일반적인 대응을 빠르게 보여 줍니다. 2000년은 경진년으로 널리 용띠라고 부르며, 일상적인 확인에는 이 연도 표가 충분합니다.",
                    "다만 음력 설 전후나 입춘을 경계로 띠를 나누는 해석은 서비스와 전통에 따라 다를 수 있습니다. 사주나 운세 판단을 위한 정확한 간지는 해당 기준을 명시한 전문 서비스에서 확인합니다.",
                ],
            },
            {
                "heading": "학교연도와 나이는 별도 축으로 봅니다",
                "paragraphs": [
                    "일반 학제로는 2007년 초등학교, 2013년 중학교, 2016년 고등학교 입학입니다. 고등학교를 졸업한 해에 대학에 입학했다면 2019학번입니다. 출생연도만으로 개인의 실제 학력을 단정하지 말고 학교 계산기는 일반 경로를 보는 참고 도구로 사용합니다.",
                    "빠른년생, 조기입학, 입학 유예, 해외 학제, 검정고시 같은 경우에는 표준 연도표와 개인 이력이 일치하지 않을 수 있습니다. 공식 증명이나 지원 자격은 학교 기록을 우선합니다.",
                ],
            },
            {
                "heading": "매년 기준연도가 바뀌므로 날짜를 함께 남깁니다",
                "paragraphs": [
                    f"이 글의 숫자는 {year}년을 기준으로 합니다. 다음 해에는 연나이와 만나이 범위가 각각 한 살씩 증가하므로 공유할 때 제목이나 메모에서 기준연도를 빼지 않는 것이 좋습니다.",
                    "AgeCalc 나이표에서 다른 출생연도의 나이도 확인할 수 있습니다. 결과를 개인 식별 정보가 포함된 주소로 공유하지 말고, 입력값 없는 계산기 링크와 계산 시점만 전달하는 방법을 권장합니다.",
                ],
            },
        ],
        faq_items=[
            {"question": f"2000년생은 {year}년에 만 {age}세인가요?", "answer": f"생일이 지났다면 만 {age}세이고, 아직 생일 전이면 만 {age - 1}세입니다."},
            {"question": "2000년생 연나이는 몇 살인가요?", "answer": f"{year}년 기준 연나이는 생일과 관계없이 {age}세입니다."},
            {"question": "2000년생은 모두 용띠인가요?", "answer": "일반적인 출생연도 표에서는 용띠입니다. 음력 설이나 입춘을 경계로 삼는 별도 해석은 기준을 따로 확인해야 합니다."},
        ],
        related_tools=[
            {"label": "출생년도별 나이표", "path": "/birth-year-age-table", "summary": "출생연도별 만나이 범위 확인"},
            {"label": "출생연도 띠 표", "path": "/birth-year-zodiac-table", "summary": "연도별 띠 확인"},
            {"label": "만나이 계산기", "path": "/age", "summary": "정확한 생일 기준 만나이 계산"},
        ],
        related_articles=[
            {"title": "2026년 만나이 계산 기준", "path": "/blog/2026-man-age-guide", "summary": "생일 전후 공식 계산법"},
            {"title": "만나이와 한국식 나이 차이", "path": "/blog/man-age-vs-korean-age", "summary": "나이 체계 비교"},
        ],
        reviewed_at="2026-07-22",
        effective_date="2026-01-01",
        expires_at="2027-01-31",
        sources=[
            {"organization": "국가법령정보센터", "title": "민법 제158조 나이의 계산과 표시", "url": "https://www.law.go.kr/법령/민법/제158조", "checked_at": "2026-07-22"},
        ],
        meta_title=f"2000년생 나이 {year}년 기준: 만나이·연나이·용띠 | AgeCalc",
        meta_description=f"2000년생은 {year}년 생일 전 만 {age - 1}세, 생일부터 만 {age}세입니다. 연나이 {age}세와 용띠 기준, 입학 연도를 확인하세요.",
        thumbnail_alt=f"2000년생의 {year}년 나이와 띠를 설명하는 AgeCalc 이미지",
    )


# Static consumers get a snapshot. Long-lived web workers also check the request year.
BIRTH_YEAR_REFERENCE_YEAR = datetime.now(ZoneInfo("Asia/Seoul")).year
BIRTH_YEAR_ARTICLES = {
    "2000-birth-year-age": build_2000_article(BIRTH_YEAR_REFERENCE_YEAR),
}
