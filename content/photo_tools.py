"""Published names, navigation groups, and templates for the added tools."""

# key, title, search summary, category, template, search aliases
KOREAN_TOOLS = (
    ('vat_calculator', '부가세 계산기', '공급가액과 부가세를 합산하거나 부가세 포함 금액을 역산합니다.', 'tax', 'photo-vat', ('부가가치세', '공급대가')),
    ('lottery_tax_calculator', '로또세금 계산기', '한국 로또 당첨금에서 예상 원천징수액과 수령액을 구합니다.', 'tax', 'photo-lottery', ('로또 실수령액', '복권 세금')),
    ('gift_tax_calculator', '증여세 계산기', '일반 현금 증여의 과세표준과 예상 증여세를 확인합니다.', 'tax', 'photo-gift', ('증여재산공제', '현금 증여')),
    ('four_insurance_calculator', '4대보험 계산기', '직장가입자의 보험료를 근로자와 사업주 부담으로 나눠 봅니다.', 'finance', 'photo-pay-insurance', ('사회보험료', '국민연금', '건강보험')),
    ('salary_calculator', '연봉·월급 계산기', '연봉과 월급을 환산하고 공제를 반영한 예상 지급액을 구합니다.', 'finance', 'photo-pay-salary', ('연봉 실수령액', '세후 월급')),
)
GLOBAL_TOOLS = (
    ('bmi_calculator', '성인 BMI·체지방률 계산기', '키와 체중으로 성인 BMI를 계산하고 체지방률 추정치를 확인합니다.', 'health-family', 'photo-wellness', ('비만도', '체질량지수', '체지방')),
    ('baby_blood_type_calculator', '아기 혈액형 확률 계산기', '부모의 ABO 혈액형 조합에서 가능한 혈액형과 유전 확률을 살펴봅니다.', 'health-family', 'photo-wellness', ('자녀 혈액형', 'ABO 유전')),
    ('lunch_menu_picker', '점심 메뉴 추천', '음식 유형을 고르고 제외하고 싶은 메뉴를 빼서 점심을 정합니다.', 'daily-tools', 'photo-lifestyle', ('오늘 점심', '점심메뉴 추천')),
    ('nickname_generator', '닉네임 생성기', '분위기와 길이를 고르면 설정에 맞는 닉네임 후보를 추천합니다.', 'daily-tools', 'photo-lifestyle', ('닉네임 추천', '닉네임 만들기')),
)
PHOTO_TOOLS = KOREAN_TOOLS + GLOBAL_TOOLS
