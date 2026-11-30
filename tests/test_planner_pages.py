"""Public entry points and private, browser-only planner contracts."""
import json
import re
import unittest
from html.parser import HTMLParser

from app import app


class PlannerMarkup(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.links = set()
        self.scripts = set()
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'a':
            self.links.add(attrs.get('href', ''))
        elif tag == 'script' and 'src' in attrs:
            self.scripts.add(attrs['src'])


class PlannerPageTests(unittest.TestCase):
    pages = {
        '/study-plan-calculator': 'school',
        '/lecture-time-calculator': 'school',
        '/meeting-planner': 'work_time',
        '/wedding-anniversary-calendar': 'anniversary',
        '/pet-anniversary-calendar': 'pets',
        '/presentation-timer-planner': 'school',
        '/running-pace-calculator': 'work_time',
    }

    def setUp(self):
        self.client = app.test_client()

    def test_planners_render_and_appear_in_correct_home_filters(self):
        home = self.client.get('/').get_data(as_text=True)
        items = json.loads(re.search(r'id="tool-finder-data"[^>]*>(.*?)</script>', home, re.S)[1])
        for path, group in self.pages.items():
            with self.subTest(path=path):
                self.assertEqual([group], [i['group'] for i in items if i['path'] == path])
                response = self.client.get(path)
                self.assertEqual(200, response.status_code)
                html = response.get_data(as_text=True)
                self.assertIn(f'rel="canonical" href="https://agecalc.cloud{path}"', html)
                markup = PlannerMarkup(html)
                script = '/annual-anniversaries' if path.endswith('-anniversary-calendar') else path
                self.assertTrue(any(src.startswith(f'/static/js{script}.js') for src in markup.scripts))
                self.assertNotRegex(' '.join(markup.scripts), r'clarity|googletagmanager|googlesyndication')
                self.assertEqual(405, self.client.post(path).status_code)
                query = self.client.get(path + '?qa=planner-private-input')
                self.assertIn('noindex', query.headers['X-Robots-Tag'])
                self.assertIn('no-store', query.headers['Cache-Control'])
                self.assertNotIn('planner-private-input', query.get_data(as_text=True))

    def test_connected_entry_points(self):
        study = '/study-plan-calculator'
        lecture = '/lecture-time-calculator'
        for source, target in [
            (study, lecture), (lecture, study), ('/world-time-converter', '/meeting-planner'),
            ('/100-day-calculator', '/wedding-anniversary-calendar'),
            ('/dog', '/pet-anniversary-calendar'), ('/cat', '/pet-anniversary-calendar'),
            (lecture, '/presentation-timer-planner'), ('/time-duration-calculator', '/running-pace-calculator'),
        ]:
            with self.subTest(source=source):
                self.assertIn(target, PlannerMarkup(self.client.get(source).get_data(as_text=True)).links)
        result = self.client.get('/d-day?date=20991225&mode=until&label=exam')
        self.assertIn(study + '#exam=2099-12-25', PlannerMarkup(result.get_data(as_text=True)).links)
