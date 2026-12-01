const test = require('node:test');
const assert = require('node:assert/strict');
const { interest, percent, wages, goal, goalDate } = require('../static/js/finance-math.js');

test('같은 원금의 예금과 월초 적금 이자와 선택 세율', () => {
    assert.deepEqual(interest(1200000,100000,12,5,10), [[1200000,60000,6000,1254000],[1200000,32500,3250,1229250]]);
});
test('할인·역산·증감·비중·일부와 정의되지 않는 나눗셈', () => {
    assert.equal(percent('discount',80000,15),68000);
    assert.equal(percent('original',68000,15),80000);
    assert.equal(percent('change',80,100),25);
    assert.equal(percent('share',20,80),25);
    assert.equal(percent('part',80000,15),12000);
    assert.throws(() => percent('original',100,100));
    assert.throws(() => percent('change',0,10));
});
test('분 단위 기본급과 수당 공제 분리', () => {
    assert.deepEqual(wages(32,0,12000,0,0),[384000,0,0,384000]);
    assert.deepEqual(wages(0,1,12000,100,10),[200,100,10,290]);
});
test('목표 전까지 월말 보정 후 납입하며 원 단위 올림', () => {
    assert.deepEqual(goal(10000000,0,'2026-11-30','2028-05-30'),[18,10000000,555556]);
    assert.deepEqual(goal(100,0,'2028-01-31','2028-03-01'),[2,100,50]);
    assert.deepEqual(goal(100,200,'2028-01-31','2028-02-01'),[1,0,0]);
    assert.throws(() => goal(100,0,'2028-01-31','2028-01-31'));
});

test('이자와 세액의 정확한 0.5원 경계를 올림한다', () => {
    assert.equal(interest(375, 375, 1, 36.8, 0)[0][1], 12);
    assert.equal(interest(375, 375, 1, 36.8, 0)[1][1], 12);
    assert.equal(interest(375000, 0, 12, 100, 0.122)[0][2], 458);
});

test('errors identify the same calculation boundary in every language', () => {
    assert.throws(() => percent('change', 0, 1), {message: 'previous'});
    assert.throws(() => percent('original', 50, 100), {message: 'original_rate'});
    assert.throws(() => goal(10, 1, '2028-01-01', '2028-01-01'), {message: 'date_order'});
});

test('목표 도달일은 첫 납입부터 세고 매달 최초 일자 또는 그달 말일에 납입한다', () => {
    const examples = [
        [[1000000, 0, 400000, '2027-01-31'], 3, '2027-03-31'],
        [[800000, 0, 400000, '2027-01-31'], 2, '2027-02-28'],
        [[800000, 0, 400000, '2028-01-31'], 2, '2028-02-29'],
        [[800000, 0, 400000, '2027-12-31'], 2, '2028-01-31'],
        [[100000, 99999, 1, '2027-01-31'], 1, '2027-01-31'],
        [[600, 0, 1, '2027-01-31'], 600, '2076-12-31'],
        [[100000000000, 0, 100000000000, '9999-12-31'], 1, '9999-12-31'],
        [[100000000000, 1, 49999999999, '1000-01-01'], 3, '1000-03-01'],
        [[2, 0, 1, '2100-01-31'], 2, '2100-02-28'],
        [[2, 0, 1, '2000-01-31'], 2, '2000-02-29']
    ];
    for (const [inputs, count, date] of examples) {
        assert.deepEqual(goalDate(...inputs), {status: 'projected', count, date}, inputs.join(', '));
    }
});

test('달성 완료·납입 없음·횟수 제한·날짜 범위를 구분한다', () => {
    const examples = [
        [[100000, 100000, 0, '2027-01-31'], 'already_reached', 0],
        [[100000, 100000000000, 100000, '2027-01-31'], 'already_reached', 0],
        [[100000, 99999, 0, '2027-01-31'], 'no_progress', null],
        [[601, 0, 1, '2027-01-31'], 'term_limit', null],
        [[2, 0, 1, '9999-12-31'], 'date_range', null]
    ];
    for (const [inputs, status, count] of examples) {
        assert.deepEqual(goalDate(...inputs), {status, count, date: null}, inputs.join(', '));
    }
});

test('도달일 계산은 정수 범위를 벗어난 금액과 유효하지 않은 달력 날짜를 거부한다', () => {
    const start = '2027-01-31';
    const invalidAmounts = [
        [0, 1, 0], [100000000001, 0, 1], [1, -1, 1], [1, 100000000001, 1],
        [1, 0, -1], [1, 0, 100000000001], ['1', 0, 1], [1, 0.5, 1],
        [1, 0, 0.5], [Infinity, 0, 1], [1, 0, NaN], [1, null, 1]
    ];
    for (const [target, saved, monthly] of invalidAmounts) {
        assert.throws(() => goalDate(target, saved, monthly, start), {message: 'invalid_parameters'});
    }
    const invalidDates = [
        undefined, 20270131, '', '0999-12-31', '10000-01-01', '2027-1-31',
        '2027-01-31T00:00:00Z', '2027-01-31\n', '2027-13-01', '2027-01-00',
        '2027-04-31', '2027-02-29'
    ];
    for (const date of invalidDates) {
        assert.throws(() => goalDate(1, 1, 0, date), {message: 'invalid_parameters'});
    }
});
