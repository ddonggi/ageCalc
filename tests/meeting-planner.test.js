const test = require('node:test');
const assert = require('node:assert/strict');
const {plan} = require('../static/js/meeting-planner.js');

const team = (zone, start, end) => ({zone, start, end});
const seoul = (start, end) => team('Asia/Seoul', start, end);
const london = (start, end) => team('Europe/London', start, end);
const newYork = (start, end) => team('America/New_York', start, end);

test('winter London overlap includes meetings ending at the deadline', () => {
    const slots = plan('2027-01-12', [seoul('09:00','19:00'), london('09:00','18:00')], 30);
    assert.deepEqual(slots.map(s => s.start[0].time), ['18:00','18:15','18:30']);
    assert.equal(slots[2].end[1].time, '10:00');
});

test('overnight availability and previous-year local dates are retained at the lower boundary', () => {
    const slots = plan('2020-01-01', [seoul('23:15','01:00'), newYork('10:00','11:00')], 60);
    assert.equal(slots.length, 1);
    assert.equal(slots[0].start[0].time, '00:00');
    assert.equal(slots[0].start[1].date, '2019-12-31');
    const last = plan('2030-12-31', [seoul('23:30','00:15'), team('UTC','14:30','15:00')], 30);
    assert.equal(last.length, 1);
    assert.equal(last[0].end[0].date, '2031-01-01');
});

test('a meeting can span the New York spring gap when every elapsed quarter fits', () => {
    const slots = plan('2027-03-14', [seoul('15:30','16:30'), newYork('01:30','03:30')], 60);
    assert.equal(slots.length, 1);
    assert.deepEqual([slots[0].start[1].time, slots[0].end[1].time], ['01:30','03:30']);
});

test('both fall-back hours remain distinct and a skipped availability gap is never accepted', () => {
    const repeat = plan('2027-11-07', [seoul('14:00','16:00'), newYork('01:00','02:00')], 30);
    const offsets = repeat.filter(s => s.start[1].time === '01:00').map(s => s.start[1].offsetMinutes);
    assert.deepEqual(offsets, [-240,-300]);
    const gap = plan('2027-11-07', [seoul('14:30','16:00'), newYork('01:30','02:30')], 90);
    assert.equal(gap.length, 0);
});

test('half-hour zones and a third participant narrow the available interval', () => {
    const slots = plan('2027-06-01', [seoul('16:00','17:30'), london('08:00','12:00'), team('Asia/Kolkata','13:00','13:30')], 30);
    assert.equal(slots.length, 1);
    assert.deepEqual(slots[0].start.map(row => row.time), ['16:30','08:30','13:00']);
});

test('rejects ambiguous windows, bad dates, repeated cities and off-grid input', () => {
    const run = (date, w) => plan(date, [seoul('09:00','18:00'), w], 30);
    assert.throws(() => run('2027-02-29', london('09:00','18:00')), /날짜/);
    assert.throws(() => run('2027-01-01', london('09:00','09:00')), /다르게/);
    assert.throws(() => run('2027-01-01', seoul('09:00','18:00')), /서로 다른/);
    assert.throws(() => run('2027-01-01', london('09:10','18:00')), /15분/);
});
