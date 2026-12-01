"""Publishing and privacy contracts for the added tool pages."""
import unittest
from html.parser import HTMLParser

from app import app


class LinkTargets(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.hrefs = set()
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.hrefs.add(dict(attrs).get('href'))


class PhotoToolRoutesTests(unittest.TestCase):
    def test_category_connections_and_private_inputs(self):
        categories = {
            'tax': ('vat-calculator', 'lottery-tax-calculator', 'gift-tax-calculator'),
            'finance': ('four-insurance-calculator', 'salary-calculator'),
            'health-family': ('bmi-calculator', 'baby-blood-type-calculator'),
            'daily-tools': ('lunch-menu-picker', 'nickname-generator'),
        }
        with app.test_client() as client:
            for prefix in ('', '/en', '/ja', '/es', '/pt-br', '/zh-cn'):
                for category, slugs in categories.items():
                    if prefix and category == 'tax':
                        hub = client.get(prefix + '/tax/')
                        self.assertEqual(hub.status_code, 200)
                        links = LinkTargets(hub.get_data(as_text=True)).hrefs
                        self.assertIn(prefix + '/business-net-profit-calculator', links)
                        self.assertTrue(all(prefix + '/' + slug not in links for slug in slugs))
                    if prefix and category in ('tax', 'finance'):
                        for slug in slugs:
                            self.assertEqual(client.get(prefix + '/' + slug).status_code, 404)
                        continue
                    hub = client.get(f'{prefix}/{category}/')
                    hub_html = hub.get_data(as_text=True)
                    links = LinkTargets(hub_html).hrefs
                    self.assertEqual(hub_html.count('<main>'), 1)
                    self.assertEqual(hub.status_code, 200)
                    for slug in slugs:
                        with self.subTest(prefix=prefix, slug=slug):
                            url = f'{prefix}/{slug}'
                            self.assertIn(url, links)
                            response = client.get(url + '?private=sample-private-input')
                            html = response.get_data(as_text=True)
                            self.assertEqual(response.status_code, 200)
                            self.assertIn('noindex', response.headers['X-Robots-Tag'])
                            self.assertIn('no-store', response.headers['Cache-Control'])
                            self.assertIn(f'<link rel="canonical" href="https://agecalc.cloud{url}"', html)
                            self.assertNotIn('sample-private-input', html)
                            self.assertNotRegex(html, r'<script[^>]+src="[^"]*(?:analytics\.js|clarity|googlesyndication)')
                            self.assertEqual(client.post(url).status_code, 405)
