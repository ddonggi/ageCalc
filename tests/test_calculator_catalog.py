"""Route, discovery and browser-only input contract for the expanded catalog."""

import unittest
from urllib.parse import urlsplit

from app import app
from content.calculator_catalog import CALCULATORS, calculator_form
from content.hub_pages import HUB_PAGE_BY_KEY
from content.locale_config import ALL_LOCALES, locale_path
from tests.test_i18n import Markup


class CalculatorCatalogTest(unittest.TestCase):
    def test_complete_ordered_catalog_and_locale_contract(self):
        self.assertEqual([item['id'] for item in CALCULATORS], list(range(1, 501)))
        domestic = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 21, 22, 28, 32,
                    33, 34, 35, 36, 37, 38, 40, 59, 79, 80, 91, 92, 93, 94,
                    111, 112, 116, 117, 118, 120, 121, 122, 128, 130,
                    131, 132, 133, 136, 140, 141, 144, 147, 191, 193}
        self.assertEqual({item['id'] for item in CALCULATORS if item['locales'] == ('ko',)}, domestic)
        self.assertEqual(2740, sum(len(item['locales']) for item in CALCULATORS))
        for item in CALCULATORS:
            for locale in item['locales']:
                with self.subTest(number=item['id'], locale=locale):
                    form = calculator_form(item['key'], locale)
                    self.assertTrue(item['title'][locale].strip())
                    self.assertTrue(form['note'].strip())
                    for field in form['fields']:
                        self.assertTrue(field['label'].strip())
                        if field['type'] == 'select':
                            self.assertIn(str(field['value']), [str(option['value']) for option in field['options']])
                    for source in form['sources']:
                        self.assertEqual(urlsplit(source['url']).scheme, 'https')
                    self.assertIn(item['key'], {link['endpoint'] for link in HUB_PAGE_BY_KEY[item['hub']]['tool_links']})

    def test_all_localized_routes_have_self_canonical_and_accurate_alternates(self):
        client = app.test_client()
        for item in CALCULATORS:
            paths = {locale: locale_path(locale, item['slug']) for locale in item['locales']}
            for locale, path in paths.items():
                with self.subTest(number=item['id'], locale=locale):
                    response = client.get(path)
                    self.assertEqual(200, response.status_code)
                    self.assertEqual('no-referrer', response.headers.get('Referrer-Policy'))
                    html = response.get_data(as_text=True)
                    markup = Markup(html)
                    self.assertEqual(locale, markup.attrs('html')[0]['lang'])
                    self.assertEqual('https://agecalc.cloud' + path, markup.attrs('link', rel='canonical')[0]['href'])
                    self.assertEqual(len(paths) if len(paths) > 1 else 0, len(markup.attrs('link', rel='alternate')))
                    self.assertIn(f'data-calculation="{item["id"]}"', html)
                    self.assertFalse(any('name' in attrs for attrs in markup.attrs('input') + markup.attrs('select') + markup.attrs('textarea')))
                    self.assertNotIn('tracking-config', html)
                    self.assertEqual(1, html.count('adsbygoogle.js'))
                    self.assertIn('data-page-recommendations', html)
                    self.assertIn('id="cookie-banner"', html)


    def test_freelance_withholding_requires_payment_date_and_income_type(self):
        html = app.test_client().get('/freelance-withholding-calculator').get_data(as_text=True)
        form = html.split('<form id="catalog-calculation"', 1)[1].split('</form>', 1)[0]
        markup = Markup(form)
        payment, = markup.attrs('input', **{'data-calculation-field': 'paymentDate'})
        income, = markup.attrs('select', **{'data-calculation-field': 'incomeType'})
        self.assertEqual('date', payment['type'])
        self.assertEqual('', payment['value'])
        for field in (payment, income):
            self.assertIn('required', field)
            self.assertNotIn('disabled', field)
        choices = form.split('id="catalog-incomeType"', 1)[1].split('</select>', 1)[0]
        options = Markup(choices).attrs('option')
        self.assertEqual([''], [item['value'] for item in options if 'selected' in item])
        self.assertEqual({'', 'general', 'exception', 'medical', 'unsupported'},
                         {item['value'] for item in options if 'disabled' not in item})

    def test_freelance_withholding_has_possible_gross_output_in_results(self):
        html = app.test_client().get('/freelance-withholding-calculator').get_data(as_text=True)
        results = html.split('data-calculation-results', 1)[1].split('</dl>', 1)[0]
        self.assertIn('가능한 세전 금액', results)
        self.assertEqual(1, len(Markup(results).attrs('dd', **{'data-result': 'possibleGross'})))

    def test_catalog_ad_loader_uses_existing_client_without_analytics(self):
        client = app.test_client()
        for path in ('/pressure-unit-converter', '/en/regular-expression-tester'):
            with self.subTest(path=path):
                html = client.get(path).get_data(as_text=True)
                self.assertEqual(1, html.count('adsbygoogle.js'))
                self.assertIn('id="consent-defaults"', html)
                self.assertNotIn('tracking-config', html)
                self.assertNotIn('analytics.js', html)
                self.assertNotIn('clarity-init.js', html)

    def test_weight_timeline_loads_calendar_math_before_its_engine(self):
        html = app.test_client().get('/weight-loss-timeline-calculator').get_data(as_text=True)
        self.assertLess(html.index('global-calculations.js'), html.index('calculator-100-dates.js'))

    def test_regex_worker_is_a_versioned_local_asset(self):
        item = next(item for item in CALCULATORS if item['id'] == 320)
        response = app.test_client().get('/en/' + item['slug'])
        markup = Markup(response.get_data(as_text=True))
        form = markup.attrs('form', id='catalog-calculation')[0]
        self.assertRegex(form['data-regex-worker'], r'^/static/js/calculator-400-regex-worker\.js\?v=[0-9a-f]+$')
        self.assertNotIn('unsafe-eval', response.headers['Content-Security-Policy'])

    def test_private_input_query_and_domestic_url_policy(self):
        client = app.test_client()
        domestic = next(item for item in CALCULATORS if item['id'] == 1)
        path = locale_path('ko', domestic['slug'])
        for locale in ALL_LOCALES[1:]:
            self.assertEqual(404, client.get(locale_path(locale, domestic['slug'])).status_code)
        response = client.get(f'{path}?salary=catalog-private-sentinel')
        html = response.get_data(as_text=True)
        self.assertNotIn('catalog-private-sentinel', html)
        self.assertNotIn('adsbygoogle.js', html)
        self.assertNotIn('tracking-config', html)
        self.assertNotIn('id="cookie-banner"', html)
        self.assertEqual('no-store', response.headers.get('Cache-Control'))
        self.assertEqual('noindex, follow', response.headers.get('X-Robots-Tag'))
