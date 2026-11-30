const test = require('node:test');
const assert = require('node:assert/strict');
const { interest, percent, wages, goal } = require('../static/js/finance-math.js');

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
