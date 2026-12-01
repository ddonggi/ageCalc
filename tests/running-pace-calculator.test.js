const test = require('node:test');
const assert = require('node:assert/strict');
const {pacePlan, elapsedClock} = require('../static/js/running-pace-calculator.js');

test('10 km in 55 minutes reaches 5 km in 27:30', () => {
    const {pace, rows} = pacePlan('10', '55:00');
    assert.equal(pace, 330);
    assert.equal(rows.length, 10);
    assert.equal(elapsedClock(rows[4].elapsed), '27:30');
    assert.equal(rows[9].elapsed, 3300);
});

test('fractional last kilometre and sub-km events finish exactly on target', () => {
    for (const [distance, time, seconds] of [['21.0975','2:00:00',7200],['42.195','4:29:59',16199],['0.4','2:07',127],['7.5','60:03',3603]]) {
        const {rows} = pacePlan(distance,time);
        assert.equal(rows.length, Math.ceil(Number(distance)));
        assert.equal(rows.at(-1).distance, Number(distance));
        assert.equal(rows.at(-1).elapsed, seconds);
        assert.equal(rows.reduce((sum, row) => sum + row.split, 0), seconds);
    }
    assert.equal(elapsedClock(3601), '1:00:01');
});

test('mile pace rounds once from the original distance and time', () => {
    for (const [distance, time, kmPace, milePace] of [
        ['10', '55:00', 330, 531],
        ['10', '55:04', 330, 532],
        ['0.4', '2:07', 318, 511],
        ['0.0256', '1:40', 3906, 6287],
        ['42.195', '4:29:59', 384, 618],
        ['200', '0:01', 0, 0],
        ['0.001', '999:59:59', 3599999000, 5793636791],
    ]) {
        const result = pacePlan(distance, time);
        assert.equal(result.pace, kmPace);
        assert.equal(result.pacePerMile, milePace);
    }
});

test('rejects missing, malformed or unsupported inputs', () => {
    for (const distance of ['0', '-2', '3.00123', '0.0001','201', '5e1']) {
        assert.throws(() => pacePlan(distance, '55:00'));
    }
    for (const time of ['0:00', '55', '1:60:00', '2:61', '05:0', '1:1:03']) {
        assert.throws(() => pacePlan('10', time));
    }
});
