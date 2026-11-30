const test = require('node:test');
const assert = require('node:assert/strict');
const { lectureSchedule, lectureDuration } = require('../static/js/lecture-time-calculator.js');

test('three 50-minute lectures at 1.5× with two breaks', () => {
    assert.deepEqual(lectureSchedule('50, 50, 50', 1.5, 10, '22:00'), {
        count: 3, playback: 6000, breaks: 1200, total: 7200, end: '다음 날 00:00'
    });
});
test('sum first then round once, with second-precision finish', () => {
    const plan = lectureSchedule('0:01\n0:01\n0:01', 2, 0, '23:59');
    assert.equal(plan.total, 2);
    assert.equal(plan.end, '당일 23:59:02');
});
test('one lecture has no breaks; slow playback can cross several midnights', () => {
    assert.equal(lectureSchedule('1500', 0.5, 30, '00:00').end, '2일 후 02:00');
    assert.equal(lectureSchedule('45:30', 1, 10, '').total, 2730);
    assert.equal(lectureDuration(2730), '45분 30초');
    assert.equal(lectureDuration(0), '0분');
});
test('blank, empty, zero or malformed durations, bad speed, break or clock', () => {
    for (const value of ['', ' ', ',20', '20,', '20,,40', '0:00', '10:60', '2h', '-1', '1:2']) {
        assert.throws(() => lectureSchedule(value, 1, 0, ''));
    }
    for (const args of [['30', 0, 1, ''], ['30', 1, -1, ''], ['30', 1, 1.1, ''], ['30', 1, 0, '24:00']]) {
        assert.throws(() => lectureSchedule(...args));
    }
});
