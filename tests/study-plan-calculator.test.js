const test = require('node:test');
const assert = require('node:assert/strict');
const { makePlan, examFromHash } = require('../static/js/study-plan-calculator.js');

test('weekday selection, exam exclusion and final review days around a leap day', () => {
    const plan = makePlan('2028-02-28', '2028-03-04', 10, [1, 2, 3, 4, 5], 2);
    assert.equal(plan.available, 5);
    assert.equal(plan.workdays, 3);
    assert.deepEqual([0, 1, 2, 3, 4].map(i => plan.row(i).amount), [4, 3, 3, 0, 0]);
    assert.deepEqual(plan.row(1), { date: '2028-02-29', weekday: 2, review: false, amount: 3, cumulative: 7 });
    assert.deepEqual(plan.row(4), { date: '2028-03-03', weekday: 5, review: true, amount: 0, cumulative: 10 });
});

test('weekends crossing New Year preserve cumulative total and distinguish spare days from review', () => {
    const plan = makePlan('2027-12-31', '2028-01-10', 2, [0, 6], 0);
    assert.equal(plan.available, 4);
    assert.deepEqual([0, 1, 2, 3].map(i => plan.row(i).date), ['2028-01-01', '2028-01-02', '2028-01-08', '2028-01-09']);
    assert.deepEqual(plan.row(3), { date: '2028-01-09', weekday: 0, review: false, amount: 0, cumulative: 2 });
});

test('zero studying days, invalid dates and invalid counts report errors', () => {
    for (const [start, exam, work, days, reviews] of [
        ['2028-03-01','2028-03-01',1,[3],0], ['2028-03-01','2028-03-02',1,[2],0],
        ['2028-03-01','2028-03-02',1,[],0], ['2028-03-01','2028-03-02',1,[3],1],
        ['2027-02-29','2027-03-01',1,[1],0], ['2028-03-01','2028-03-02',0,[3],0],
        ['2028-03-01','2028-03-02',1.5,[3],0], ['2028-03-01','2028-03-02',1,[3],-1]
    ]) assert.throws(() => makePlan(start, exam, work, days, reviews));
});

test('only an exact supported exam date fragment can prefill the exam', () => {
    assert.equal(examFromHash('#exam=2028-02-29'), '2028-02-29');
    for (const hash of ['', '#exam=2027-02-29', '#exam=0000-01-01', '#exam=2027-03-01&n=1', '#exam=hello']) {
        assert.equal(examFromHash(hash), '');
    }
});

test('can read either end of a long schedule without constructing millions of rows', () => {
    const plan = makePlan('1000-01-01', '9999-12-31', 120, [0,1,2,3,4,5,6], 1);
    assert.equal(plan.row(0).date, '1000-01-01');
    assert.equal(plan.row(plan.available - 1).date, '9999-12-30');
    assert.equal(plan.row(plan.available - 1).cumulative, 120);
});
