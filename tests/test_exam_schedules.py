"""B11 official-date expectations and safe preset boundary contracts."""
import importlib.util
import unittest
from datetime import date
from unittest.mock import patch


class ExamSchedulesTests(unittest.TestCase):
    def schedules(self):
        self.assertIsNotNone(importlib.util.find_spec('content.exam_schedules'), 'B11 schedule module must exist')
        from content import exam_schedules
        return exam_schedules

    def test_official_dates_and_derived_hundred_days(self):
        rows = [row for row in self.schedules().build_exam_presets(date(2026, 10, 31)) if row.get('kind') == 'csat']
        self.assertEqual([(r['academic_year'], r['execution_year'], r['exam_date'], r['d100_date'], r['date_digits']) for r in rows], [
            (2027, 2026, '2026-11-19', '2026-08-11', '20261119'),
            (2028, 2027, '2027-11-18', '2027-08-10', '20271118'),
            (2029, 2028, '2028-11-16', '2028-08-08', '20281116')])
        self.assertTrue(all(r['source_institution'] == '교육부' for r in rows))
        self.assertTrue(all(r['can_fill'] and r['state'] == 'upcoming' for r in rows))
        self.assertEqual([r['score_notice_date'] for r in rows],
                         ['2026-12-11', '2027-12-10', '2028-12-08'])

    def test_national_grade9_official_date_and_review_boundaries(self):
        module = self.schedules()
        for today, state, can_fill in [
            (date(2026, 11, 30), 'upcoming', True),
            (date(2027, 1, 10), 'upcoming', True),
            (date(2027, 1, 11), 'needs_review', False),
            (date(2027, 3, 27), 'needs_review', False),
            (date(2027, 3, 28), 'ended', False),
        ]:
            with self.subTest(today=today):
                rows = {row['id']: row for row in module.build_exam_presets(today)}
                self.assertIn('national-grade9-written-2027', rows)
                row = rows['national-grade9-written-2027']
                self.assertEqual((row['state'], row['can_fill']), (state, can_fill))
                self.assertEqual(row['kind'], 'national_grade9')
                self.assertEqual(row['label'], '2027년 국가직 9급 공채 필기시험')
                self.assertNotIn('academic_year', row)
                self.assertNotIn('score_notice_date', row)
                self.assertEqual(row['execution_year'], 2027)
                self.assertEqual(row['exam_date'], '2027-03-27')
                self.assertEqual(row['date_digits'], '20270327')
                self.assertEqual(row['d100_date'], '2026-12-17')
                self.assertEqual(row['source_institution'], '인사혁신처')
                self.assertEqual(row['source_url'], 'https://www.mpm.go.kr/mpm/comm/noti/mpmNotice/?boardId=bbs_0000000000000205&cntId=1134&mode=view')
                self.assertEqual(row['published_on'], '2026-11-05')
                self.assertEqual(row['verified_on'], '2026-11-30')
                self.assertEqual(row['review_due'], '2027-01-10')

        record = next(dict(row) for row in module.EXAM_SCHEDULES if row['id'] == 'national-grade9-written-2027')
        record['review_due'] = '2027-03-27'
        with patch.object(module, 'EXAM_SCHEDULES', [record]):
            row = module.build_exam_presets(date(2027, 3, 27))[0]
            self.assertEqual((row['state'], row['can_fill']), ('today', True))

    def test_review_deadline_and_ended_priority(self):
        module = self.schedules()
        for today, state, fill in [(date(2026,11,12),'upcoming',True), (date(2026,11,13),'needs_review',False), (date(2026,11,19),'needs_review',False), (date(2026,11,20),'ended',False)]:
            with self.subTest(today=today):
                row = module.build_exam_presets(today)[0]
                self.assertEqual((row['state'],row['can_fill']), (state,fill))
        records = [dict(r) for r in module.EXAM_SCHEDULES]
        records[0]['review_due'] = '2026-11-19'
        with patch.object(module, 'EXAM_SCHEDULES', records):
            self.assertEqual(module.build_exam_presets(date(2026,11,19))[0]['state'], 'today')
        records[0]['enabled'] = False
        with patch.object(module, 'EXAM_SCHEDULES', records):
            row = module.build_exam_presets(date(2027,1,1))[0]
            self.assertEqual((row['state'], row['can_fill']), ('under_review', False))
        self.assertEqual(module.build_exam_presets(date(2027,3,31))[1]['state'], 'upcoming')
        self.assertEqual(module.build_exam_presets(date(2027,4,1))[1]['state'], 'needs_review')

    def test_2029_review_deadline_is_inclusive(self):
        module = self.schedules()
        for today, state, can_fill in [
            (date(2027, 3, 31), 'upcoming', True),
            (date(2027, 4, 1), 'needs_review', False),
        ]:
            with self.subTest(today=today):
                rows = {row['id']: row for row in module.build_exam_presets(today)}
                self.assertIn('csat-academic-2029', rows)
                row = rows['csat-academic-2029']
                self.assertEqual((row['state'], row['can_fill']), (state, can_fill))
                self.assertEqual(row['published_on'], '2026-08-18')
                self.assertEqual(row['verified_on'], '2026-11-29')
                self.assertEqual(row['review_due'], '2027-03-31')

    def test_projection_does_not_mutate_source(self):
        module = self.schedules()
        rows = module.build_exam_presets(date(2026,10,31))
        rows[0]['exam_date'] = '2000-01-01'
        self.assertEqual(module.build_exam_presets(date(2026,10,31))[0]['exam_date'], '2026-11-19')
        with self.assertRaises(TypeError):
            module.EXAM_SCHEDULES[0]['enabled'] = False

    def test_invalid_metadata_is_rejected(self):
        module = self.schedules()
        for key, value in [('academic_year',True), ('execution_year',2025), ('exam_date','2026-02-30'), ('exam_date','20261119'), ('enabled',1), ('source_url','javascript:alert(1)'), ('source_title',''), ('published_on','bad'), ('verified_on','2026-13-01'), ('review_due',''), ('label','x'*41), ('id','')]:
            with self.subTest(key=key,value=value):
                record = dict(module.EXAM_SCHEDULES[0]); record[key] = value
                with self.assertRaises(ValueError):
                    module.validate_exam_schedules([record])
        with self.assertRaises(ValueError):
            module.validate_exam_schedules([module.EXAM_SCHEDULES[0]] * 2)

    def test_invalid_score_notice_metadata_is_rejected(self):
        module = self.schedules()
        csat = dict(module.EXAM_SCHEDULES[0])
        grade9 = dict(module.EXAM_SCHEDULES[-1])
        for changes in (
            {'score_notice_date': '2026-11-19'},
            {'score_notice_date': '2026-11-18'},
            {'score_notice_date': '2027-01-01'},
            {'score_notice_date': '2026-12-32'},
            {'score_notice_source_url': 'javascript:alert(1)'},
            {'score_notice_source_url': True},
        ):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                module.validate_exam_schedules([{**csat, **changes}])
        with self.assertRaises(ValueError):
            module.validate_exam_schedules([{**grade9, 'score_notice_date': '2027-04-01'}])
        csat.pop('score_notice_date', None)
        csat['score_notice_source_url'] = csat['source_url']
        with self.assertRaises(ValueError):
            module.validate_exam_schedules([csat])

    def test_kind_controls_academic_year_and_requires_source_institution(self):
        module = self.schedules()
        original = dict(module.EXAM_SCHEDULES[0])
        for record in [
            {**original, 'kind': 'unknown'},
            {**original, 'kind': []},
            {**original, 'source_institution': ' '},
            {**original, 'kind': 'national_grade9'},
            {key: value for key, value in original.items() if key != 'academic_year'},
        ]:
            with self.subTest(record=record), self.assertRaises(ValueError):
                module.validate_exam_schedules([record])


class DDayIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import app
        cls.module = app
        cls.client = app.app.test_client()

    def test_single_server_today_snapshot_and_get_preserved(self):
        from flask import template_rendered
        captured = []
        def receive(sender, template, context, **extra):
            captured.append(context)
        template_rendered.connect(receive, self.module.app)
        try:
            with patch.object(self.module, '_current_local_date', return_value=date(2026,10,31)):
                response = self.client.get('/d-day?date=20261119&mode=until&label=exam')
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers.get('Cache-Control'), 'no-store')
            self.assertEqual(response.headers.get('X-Robots-Tag'), 'noindex, follow')
            self.assertEqual(captured[-1].get('dday_today'), '2026-10-31')
            self.assertEqual(captured[-1]['dday_result']['days'], 19)
            self.assertEqual(captured[-1]['dday_values']['label'], 'exam')
            self.assertEqual(captured[-1]['dday_exam_presets'][0]['state'], 'upcoming')
            presets = {row['id']: row for row in captured[-1]['dday_exam_presets']}
            self.assertIn('csat-academic-2029', presets)
            self.assertEqual(presets['csat-academic-2029']['date_digits'], '20281116')
            self.assertTrue(presets['csat-academic-2029']['can_fill'])
            self.assertEqual(presets['national-grade9-written-2027']['date_digits'], '20270327')
        finally:
            template_rendered.disconnect(receive, self.module.app)

    def test_score_notices_are_read_only_in_existing_csat_cards(self):
        for day in (10, 11, 12):
            with (self.subTest(day=day),
                  patch.object(self.module, '_current_local_date', return_value=date(2026, 12, day))):
                response = self.client.get('/d-day')
                self.assertEqual(response.status_code, 200)
                html = response.get_data(as_text=True)
                presets = html.split('aria-labelledby="dday-presets-heading"', 1)[1].split('</section>', 1)[0]
                cards = presets.split('<article class="section-card">')[1:]
                self.assertEqual(len(cards), 4)
                for card, score_notice, exam in zip(cards[:3], ('2026-12-11', '2027-12-10', '2028-12-08'),
                                                     (None, '2027-11-18', '2028-11-16')):
                    self.assertIn(f'<time datetime="{score_notice}">{score_notice}</time>', card)
                    self.assertNotIn(f'#exam={score_notice}', card)
                    if exam:
                        self.assertIn(f'#exam={exam}', card)
                    else:
                        self.assertNotIn('#exam=', card)
                self.assertIn('boardSeq=106592', cards[0])
                self.assertIn('#exam=2027-03-27', cards[3])
                self.assertNotIn('성적 통지일', cards[3])
                self.assertNotIn('성적 통지일', self.client.get('/en/d-day').get_data(as_text=True))

    def test_korean_referrer_and_query_rejection(self):
        self.assertEqual(self.client.get('/d-day').headers.get('Referrer-Policy'), 'no-referrer')
        self.assertEqual(self.client.get('/en/d-day').headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin')
        for query in ['date=20261119&mode=until&label=a&extra=b', 'date=20261119&date=20261120&mode=until&label=a', 'date=20260230&mode=until&label=a', 'date=20261119&mode=invalid&label=a']:
            response = self.client.get('/d-day?' + query)
            self.assertEqual(response.status_code, 302)
            self.assertEqual(response.headers['Location'], '/d-day')
