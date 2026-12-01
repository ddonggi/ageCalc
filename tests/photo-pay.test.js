'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { insurance, salary } = require('../static/js/photo-pay.js');

test('2026년 직장가입자 근로자·사업주 부담과 업종별 산재보험을 계산한다', () => {
    assert.deepEqual(insurance(3000000, 12, 25, 8), {
        pension: 142500, health: 107850, care: 14170, employment: 27000,
        employmentTraining: 7500, accident: 25800, workerTotal: 291520, employerTotal: 324820,
    });
    assert.equal(insurance(3000000, 12, 85, 185).accident, 556800);
    assert.equal(insurance(3000999, 12).pension, 142500);
});

test('6월과 7월의 국민연금 상하한과 건강보험 상하한을 적용한다', () => {
    assert.equal(insurance(10000000, 6).pension, 302570);
    assert.equal(insurance(10000000, 7).pension, 313020);
    assert.equal(insurance(390000, 6).pension, 19000);
    assert.equal(insurance(1, 7).pension, 19470);
    assert.equal(insurance(1, 12).health, 10080);
    assert.equal(insurance(130000000, 12).health, 4591740);
    assert.throws(() => insurance(3000000, 13), RangeError);
    assert.throws(() => insurance(0, 12), RangeError);
});

test('연봉 환산 후 보험과 직접 입력한 세금을 별도로 반영한다', () => {
    const result = salary('annual', 42000000, 12, 0, 127220, 12720);
    assert.equal(result.annual, 42000000);
    assert.equal(result.monthly, 3500000);
    assert.equal(result.premiums.workerTotal, 340100);
    assert.equal(result.withholding, 139940);
    assert.equal(result.takeHome, 3019960);
    assert.equal(salary('monthly', 3700000, 12, 200000, 127220, 12720).takeHome, 3219960);
    assert.equal(salary('monthly', 1000000, 12, 0, null, 0).takeHome, null);
    assert.equal(salary('monthly', 1000000, 12, 0, 0, 0).takeHome, 902830);
    assert.throws(() => salary('monthly', 1000000, 12, 1000001, 0, 0), RangeError);
    assert.throws(() => salary('monthly', 1000000, 12, 0, 1000000, 0), RangeError);
    assert.throws(() => salary('monthly', 1, 12, 0, 0, 0), /예상 보험료보다 적습니다/);
    assert.throws(() => salary('monthly', 3000000, 12, 3000000, 0, 0), /월 보수가 1원 이상/);
});
