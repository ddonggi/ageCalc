"""Independent URL baseline recorded from c81bd94 before localization."""
KOREAN_REVIEW_PATHS = frozenset('''
/
/about
/contact
/vat-calculator
/lottery-tax-calculator
/gift-tax-calculator
/four-insurance-calculator
/salary-calculator
/bmi-calculator
/baby-blood-type-calculator
/lunch-menu-picker
/nickname-generator
/references
/privacy
/terms
/age
/birth-year-age-table
/age-gap-calculator
/baby-months-table
/annual-age-calculator
/age-comparison-table
/korean-age-guide
/birth-year-zodiac-table
/baby-months
/parent-child
/school-grade-calculator
/grade-birth-year-table
/college-entry-year-calculator
/100-day-calculator
/birthday-dday-calculator
/d-day
/korean-holiday-calendar
/days-between-dates
/time-duration-calculator
/weekly-work-hours-calculator
/deposit-interest-calculator
/percentage-calculator
/hourly-pay-calculator
/savings-goal-calculator
/shift-calendar
/wedding-anniversary-calendar
/pet-anniversary-calendar
/presentation-timer-planner
/running-pace-calculator
/study-plan-calculator
/lecture-time-calculator
/meeting-planner
/world-time-converter
/date-add-subtract-calculator
/lunar-birthday-calculator
/pet-age-table
/pet-months-table
/dog
/cat
/guide
/faq
/guides/age-calculation-2026
/guides/reference-date-age-guide
/guides/lunar-birthday-age-guide
/guides/birth-year-age-table-guide
/guides/korean-age-vs-annual-age
/guides/sixtieth-seventieth-eightieth-age-guide
/guides/generation-by-birth-year-guide
/guides/school-entry-year-guide
/guides/elementary-school-entry-target-2026
/guides/school-grade-birth-year-guide
/guides/early-birth-school-grade-guide
/guides/baby-months-calculation-guide
/guides/100-day-calculation-guide
/guides/birthday-dday-calculation-guide
/guides/baby-anniversary-calculation-guide
/guides/parent-child-age-gap-guide
'''.split())
GLOBAL_SLUGS = ('bmi-calculator', 'baby-blood-type-calculator', 'lunch-menu-picker', 'nickname-generator', 'deposit-interest-calculator', 'percentage-calculator', 'hourly-pay-calculator', 'savings-goal-calculator', 'age-calculator', 'birthday-dday-calculator', 'd-day', 'baby-months', '100-day-calculator', 'age-gap-calculator', 'days-between-dates', 'date-add-subtract-calculator', 'time-duration-calculator')
GLOBAL_PREFIXES = ('en', 'ja', 'es', 'pt-br', 'zh-cn')
REGIONAL_REVIEW_PATHS = frozenset({
    '/ja/business-days-calculator',
    '/pt-br/business-days-calculator',
    '/ja/school-year-calculator',
    '/en/date-of-birth-calculator',
    '/pt-br/date-of-birth-calculator',
    '/ja/japanese-era-converter',
})
REVIEW_URLS = {'https://agecalc.cloud' + path for path in KOREAN_REVIEW_PATHS} | {
    f'https://agecalc.cloud/{prefix}/{slug}' for prefix in GLOBAL_PREFIXES for slug in GLOBAL_SLUGS
} | {'https://agecalc.cloud' + path for path in REGIONAL_REVIEW_PATHS}


# The existing public baseline stays independent. The reviewed new catalog has
# its own complete ID, locale, navigation and routing contract.
from content.calculator_catalog import CALCULATORS
from content.locale_config import locale_path

REVIEW_URLS |= {
    'https://agecalc.cloud' + locale_path(locale, item['slug'])
    for item in CALCULATORS for locale in item['locales']
}
