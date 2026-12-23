"""UI regressions shared by the Korean tools and localized calculators."""
import unittest
from html.parser import HTMLParser

from app import app
from content.i18n import catalog


class PageStructure(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.main_count = 0
        self.donation = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'main' or attrs.get('role') == 'main':
            self.main_count += 1
        if tag == 'img' and 'donationQR.svg' in attrs.get('src', ''):
            self.donation.append((attrs.get('width'), attrs.get('height')))


class ReadabilityTests(unittest.TestCase):
    def test_single_main_and_bounded_donation_image(self):
        with app.test_client() as client:
            for path in ('/', '/age', '/about', '/privacy', '/d-day', '/parent-child', '/baby-months',
                         '/dog', '/cat', '/school-grade-calculator', '/bmi-calculator',
                         '/qr-code-image-generator', '/salary-calculator', '/four-insurance-calculator'):
                with self.subTest(path=path):
                    response = client.get(path)
                    self.assertEqual(response.status_code, 200)
                    page = PageStructure(response.get_data(as_text=True))
                    self.assertEqual(page.main_count, 1)
                    self.assertEqual(len(page.donation), 1)
                    width, height = page.donation[0]
                    self.assertEqual(width, height)
                    self.assertLessEqual(int(width), 112)

    def test_time_footer_uses_policy_label_not_input_notice(self):
        with app.test_client() as client:
            for lang in ('en', 'ja', 'es', 'pt-BR', 'zh-CN'):
                with self.subTest(lang=lang):
                    html = client.get(f'/{lang.lower()}/time-duration-calculator').get_data(as_text=True)
                    common = catalog(lang)['common']
                    self.assertIn(f'href="/privacy">{common["privacy"]} ({common["korean_only"]})</a>', html)
                    self.assertIn(catalog(lang)['pages']['time_duration_calculator']['ui']['privacy'], html.split('<footer')[0])
