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

test('2026년 11월부터 건강보험료 대비 비율을 먼저 반올림하고 보험료는 10원 미만을 버린다', () => {
    for (let month = 1; month <= 12; month++) {
        const period = '2026-' + String(month).padStart(2, '0');
        const result = insurance(2005000, period);
        assert.equal(result.health, 72070);
        assert.equal(result.care, month <= 10 ? 9470 : 9460);
        assert.deepEqual(result, insurance(2005000, month));
    }
});

test('2027년 1월에 연금은 각 5%, 장기요양은 건강보험료의 13.90%로 전환한다', () => {
    const dec = insurance(3000000, '2026-12');
    const jan = insurance(3000000, '2027-01');
    assert.deepEqual([dec.pension, dec.care], [142500, 14170]);
    assert.deepEqual([jan.pension, jan.health, jan.care], [150000, 107850, 14990]);
    assert.equal(insurance(2884000, '2027-01').care, 14410);
    for (let month = 1; month <= 6; month++) {
        const period = '2027-0' + month;
        assert.equal(insurance(10000000, period).pension, 329500);
        assert.equal(insurance(390000, period).pension, 20500);
    }
});

test('미지원 월과 잘못된 문자열에 이전 기간을 대입하지 않는다', () => {
    for (const period of ['2025-12', '2026-00', '2026-13', '2027-1', '2027-07',
        '2027-12', '2028-01', '12', '', null, undefined]) {
        assert.throws(() => insurance(10000000, period), RangeError);
        assert.throws(() => salary('monthly', 10000000, period, 0, 0, 0), RangeError);
    }
});

test('2027년부터 실업급여는 양쪽 각 1%이고 고용안정과 산재보험은 사업주만 부담한다', () => {
    const dec = insurance(3000000, '2026-12');
    assert.equal(dec.workerTotal, 291520);
    for (const period of ['2027-01', '2027-06']) {
        assert.deepEqual(insurance(3000000, period, 25, 8), {
            pension: 150000, health: 107850, care: 14990, employment: 30000,
            employmentTraining: 7500, accident: 25800, workerTotal: 302840, employerTotal: 336140,
        });
        const unknown = insurance(3000000, period, 85);
        assert.equal(unknown.employmentTraining, 25500);
        assert.equal(unknown.workerTotal, 302840);
        assert.equal(unknown.accident, null);
        assert.equal(unknown.employerTotal, null);
        const mining = insurance(3000000, period, 85, 185);
        assert.equal(mining.accident, 556800);
        assert.equal(mining.workerTotal, 302840);
        assert.equal(mining.employerTotal, 885140);
    }
});

test('2027년 가입자는 80만 원 미만도 계산하고 건강보험 상하한 적용 후 장기요양을 절사한다', () => {
    for (const [base, health, care] of [
        [100000, 10080, 1400], [280667, 10080, 1400], [280668, 10090, 1400],
        [2999999, 107840, 14980], [3000000, 107850, 14990],
        [131176356, 4715780, 655490], [131176357, 4715790, 655490], [150000000, 4715790, 655490],
    ]) {
        const result = insurance(base, '2027-01');
        assert.deepEqual([result.health, result.care], [health, care], String(base));
    }
    assert.equal(insurance(799999, '2027-01').employment, 7990);
    assert.equal(insurance(800000, '2027-01').employment, 8000);
});

test('2027년 산재 업종 없이도 세금 공제 전 월급을 제공하고 두 세액을 입력해야 실수령액을 계산한다', () => {
    for (const [income, local, expected] of [
        [null, null, null], [null, 0, null], [0, null, null], [0, 0, 2697160], [10000, 1000, 2686160],
    ]) {
        const pay = salary('monthly', 3000000, '2027-01', 0, income, local);
        assert.equal(pay.afterInsurance, 2697160);
        assert.equal(pay.takeHome, expected);
    }
    assert.throws(() => salary('monthly', 3000000, '2027-06', 0, 2697160, 1), RangeError);
});

test('두 도구의 근로자 공제가 같고 원천징수 공란과 0원이 구분된다', () => {
    for (const period of ['2026-06', '2026-07', '2026-10', '2026-11', '2026-12', '2027-01', '2027-06']) {
        for (const base of [100000, 799999, 2005000, 2884000, 3000000, 10000000, 150000000]) {
            const direct = insurance(base, period, 25, 8);
            const pay = salary('monthly', base + 200000, period, 200000, 0, 0);
            for (const key of ['pension', 'health', 'care', 'employment', 'workerTotal']) {
                assert.equal(pay.premiums[key], direct[key], key);
            }
        }
    }
    for (const taxes of [[null, null], [null, 0], [0, null]]) {
        assert.equal(salary('monthly', 3000000, '2026-12', 0, ...taxes).takeHome, null);
    }
    assert.equal(salary('monthly', 3000000, '2026-12', 0, 0, 0).takeHome, 2708480);
});
