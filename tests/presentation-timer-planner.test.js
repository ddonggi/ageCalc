const test = require('node:test');
const assert = require('node:assert/strict');
const {presentationPlan, elapsed} = require('../static/js/presentation-timer-planner.js');

test('ten minutes with two minutes of questions and eight slides', () => {
    const plan = presentationPlan('10', '2', 8);
    assert.equal(plan.available, 480);
    assert.deepEqual(plan.slide(4), {seconds: 60, deadline: 240});
    assert.equal(plan.slide(8).deadline + plan.questions, 600);
});

test('whole seconds are conserved when the division has a remainder', () => {
    const plan = presentationPlan('7:30', '1', 8);
    const times = Array.from({length: 8}, (_, i) => plan.slide(i + 1).seconds);
    assert.deepEqual(times, [49, 49, 49, 49, 49, 49, 48, 48]);
    assert.equal(elapsed(plan.slide(6).deadline), '4:54');
    assert.equal(elapsed(plan.slide(8).deadline), '6:30');
});

test('single second, absent questions, upper bound', () => {
    assert.deepEqual(presentationPlan('0:01', '0', 1).slide(1), {seconds: 1, deadline: 1});
    assert.deepEqual(presentationPlan('1440', '0', 86400).slide(86400), {seconds: 1, deadline: 86400});
});

test('invalid durations, counts and insufficient time', () => {
    for (const value of ['', '-1', '1.2', '1:99', '1:2', '0', '1440:01']) {
        assert.throws(() => presentationPlan(value, '0', 1));
    }
    for (const args of [['2', '2', 1], ['1', '2', 1], ['1', '0:59', 2], ['1', '', 1], ['1', '0', 0], ['1', '0', 1.5]]) {
        assert.throws(() => presentationPlan(...args));
    }
});
