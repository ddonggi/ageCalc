'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const specs = require('../content/calculator_catalog_money2.json');
require('../static/js/calculator-200-money2.js');

function compute(id, additional = {}) {
    const spec = specs.find(item => item.id === id);
    const entries = spec.fields.map(field => [field.id, String(additional[field.id] ?? field.value)]);
    return globalThis.AgeCalc100[id](Object.fromEntries(entries));
}

function close(actual, expected, tolerance = 1e-7) {
    assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
}

test('all 30 tools expose finite numeric defaults matching the catalogs and locale scope', () => {
    const domestic = new Set([111, 112, 116, 117, 118, 120, 121, 122, 128, 130]);
    assert.deepEqual(specs.map(item => item.id), Array.from({length: 30}, (_, i) => 101 + i));
    for (const item of specs) {
        const answer = compute(item.id);
        const languages = domestic.has(item.id) ? ['ko'] : ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN'];
        assert.deepEqual(Object.keys(item.title), languages);
        assert.deepEqual(Object.keys(item.note), languages);
        for (const entry of [...item.fields, ...item.results]) {
            assert.deepEqual(Object.keys(entry.label), languages);
            if (entry.options) {
                for (const option of entry.options) assert.deepEqual(Object.keys(option.label), languages);
            }
        }
        for (const result of item.results) {
            assert.ok(Number.isFinite(answer[result.id]), `${item.id}: ${result.id}`);
        }
        if (item.schedule) assert.ok(answer.schedule.every(row => row.length === item.schedule.columns.length));
    }
});

test('savings, ETF fees, CAGR, recovery, and investment scenarios agree with known values', () => {
    assert.deepEqual(compute(101), {gross: 350000, tax: 53900, net: 296100, maturity: 10296100});
    assert.equal(compute(101, {principal: 100, rate: 12, months: 2, taxes: 0, method: 'monthly'}).maturity, 102.01);
    close(compute(102, {start: 100, end: 121, years: 2}).annual, 10);
    close(compute(102, {start: 100, end: 81, years: 2}).annual, -10);
    assert.deepEqual(compute(103, {loss: 100}), {value: 0, lost: 1000000});
    assert.equal(compute(103).recovery, 100);
    assert.equal(compute(104, {expense: 0}).difference, 0);
    assert.deepEqual(compute(106, {start: 100, monthly: 20, months: 3, annually: 0}), {invested: 160, return: 0, balance: 160});
    assert.ok(compute(106, {timing: 'start'}).balance > compute(106, {timing: 'end'}).balance);
});

test('bond model handles par, zero-coupon discounts, and negative yield', () => {
    close(compute(105, {price: 1000000}).ytm, 4);
    close(compute(105, {face: 121, price: 100, yield: 0, periods: 2, frequency: 1}).ytm, 10);
    close(compute(105, {face: 81, price: 100, yield: 0, periods: 2, frequency: 1}).ytm, -10);
    assert.ok(compute(105, {face: 100, price: 1e8, yield: 0}).ytm < 0);
});

test('retirement, loan and installment cash flows cover zero rates and cent splits', () => {
    assert.equal(compute(107, {income: 4000000}).target, 0);
    assert.equal(compute(108, {annual: 2, inflation: 2}).target, 1700000 * 25 * 12);
    assert.deepEqual(compute(109, {principal: 1200, oldRate: 0, newRate: 0, oldMonths: 12, newMonths: 6, fees: 10}),
        {oldPayment: 100, newPayment: 200, oldInterest: 0, newCost: 10, savings: -10});
    const installment = compute(110, {purchase: 100, months: 3, exempt: 3});
    assert.deepEqual(installment.schedule, [[1, 33.34, 0, 33.34], [2, 33.33, 0, 33.33], [3, 33.33, 0, 33.33]]);
    assert.equal(installment.total, 100);
    assert.equal(compute(110).fees, 97500);
    assert.throws(() => compute(110, {months: 3, exempt: 4}), RangeError);
});

test('Korean payroll uses statutory parameters at illustrative and boundary values', () => {
    assert.deepEqual(compute(111), {reference: 3500000, national: 68340, local: 6830, net: 1374830});
    assert.equal(compute(112).national, 1020000);
    assert.equal(compute(116, {average: 200000}).daily, 100000);
    assert.equal(compute(116, {average: 100001}).daily, 70001);
    assert.equal(compute(117, {hourly: 10000, hours: 1, overtime: 1, night: 1, holiday: 0, over8: 0, contractual: 0}).total, 20000);
    assert.throws(() => compute(117, {hours: 2, night: 3}), RangeError);
    assert.deepEqual(compute(118, {gross: 5000000, years: 5}), {base: 0, income: 0, local: 0, net: 5000000});
    assert.deepEqual(compute(118), {base: 13600000, income: 680000, local: 68000, net: 49252000});
    assert.deepEqual([2000000, 2500000, 5000000, 6000000, 8000000].map(net => compute(120, {net}).attachable),
        [0, 0, 2500000, 3000000, 4500000]);
    assert.equal(compute(121, {income: 20000000, deductions: 0, credits: 0}).assessed, 1740000);
    assert.deepEqual(compute(122, {gross: 123456, exempt: 0, rate: 3, localRatio: 10}),
        {base: 123456, national: 3700, local: 370, withheld: 4070, net: 119386});
});

test('pricing and customs account for losses, eligibility thresholds, and batch VAT rounding', () => {
    assert.equal(compute(123, {revenue: 0}).margin, null);
    assert.equal(compute(125, {price: 5, variable: 10, fixed: 20}).pieces, null);
    assert.equal(compute(125, {price: 9, variable: 4, fixed: 11}).pieces, 3);
    assert.equal(compute(125, {price: 5, variable: 5, fixed: 0}).pieces, 0);
    assert.equal(compute(126).price, 18000);
    assert.throws(() => compute(126, {margin: 90, fee: 10}), RangeError);
    assert.equal(compute(127).profit, 9075);
    for (const [clearance, boundary] of [['ordinary', 150], ['us', 200]]) {
        assert.equal(compute(128, {purchase: boundary, clearance}).tax, 0);
        assert.ok(compute(128, {purchase: boundary + .01, clearance}).tax > 0);
    }
    assert.equal(compute(129).perUnit, 43471);
    assert.deepEqual(compute(130), {supply: 30000, tax: 3000, total: 33000});
    assert.deepEqual(compute(130, {price: 5, quantity: 1, mode: 'supply'}), {supply: 5, tax: 1, total: 6});
    assert.deepEqual(compute(130, {price: 6, quantity: 1, mode: 'total'}), {supply: 5, tax: 1, total: 6});
    assert.throws(() => compute(130, {price: 1e12, quantity: 1e6}), RangeError);
});
