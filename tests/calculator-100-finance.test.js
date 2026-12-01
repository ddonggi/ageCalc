const assert = require('node:assert/strict');
const test = require('node:test');

const definitions = require('../content/calculator_catalog_finance.json');
require('../static/js/calculator-100-finance.js');

function calculate(id, input = {}) {
    const definition = definitions.find(item => item.id === id);
    const defaults = Object.fromEntries(definition.fields.map(field => [field.id, field.value]));
    const values = Object.fromEntries(Object.entries({...defaults, ...input}).map(([key, value]) => [key, String(value)]));
    return globalThis.AgeCalc100[id](values);
}

test('all 31 finance forms supply known fields and finite results in their sample', () => {
    assert.equal(definitions.length, 31);
    for (const item of definitions) {
        const answer = calculate(item.id);
        assert.ok(item.results.length > 0, item.slug);
        for (const result of item.results) {
            const value = answer[result.id];
            assert.ok(value === null || typeof value === 'string' || Number.isFinite(value), `${item.slug}: ${result.id}`);
        }
        if (item.schedule) {
            assert.ok(answer.schedule.length > 0);
            assert.ok(answer.schedule.every(row => row.length === item.schedule.columns.length));
        }
        const labels = [...item.fields, ...item.results, ...item.fields.flatMap(field => field.options ?? [])];
        for (const label of labels) {
            assert.deepEqual(Object.keys(label.label), Object.keys(item.title), `${item.slug}: ${label.id}`);
        }
    }
});

test('both mortgage payment modes preserve principal and include the interest-only period', () => {
    const mortgage = calculate(17, {principal: 12000, annual: 12, months: 4, grace: 2, method: 'principal'});
    assert.deepEqual(mortgage.schedule, [[1, 120, 0, 120, 12000], [2, 120, 0, 120, 12000],
        [3, 6120, 6000, 120, 6000], [4, 6060, 6000, 60, 0]]);
    assert.equal(mortgage.total, 12420);
    const fixed = calculate(18, {principal: 1000, annual: 0, months: 4});
    assert.equal(fixed.first, 250);
    assert.equal(fixed.interest, 0);
    const principal = calculate(19, {principal: 900, annual: 12, months: 3});
    assert.equal(principal.first, 309);
    assert.equal(principal.last, 303);
    assert.equal(principal.interest, 18);
    assert.throws(() => calculate(17, {months: 3, grace: 3}), RangeError);
});

test('loan eligibility estimates handle fully used DSR and independent LTV ceilings', () => {
    assert.equal(calculate(21, {income: 60000000, current: 25000000, ceiling: 40}).cap, 0);
    const dsr = calculate(21, {income: 60000000, current: 20000000, requested: 4000000, annual: 0, stress: 0, years: 1});
    assert.equal(dsr.cap, 4000000);
    assert.equal(dsr.dsr, 40);
    assert.equal(calculate(22, {price: 500000000, existing: 50000000, ceiling: 40, fixedCap: 120000000}).cap, 120000000);
});

test('property calculators use middle-band acquisition rounding and apply housing-specific caps', () => {
    assert.deepEqual(calculate(33, {price: 700000000}), {rate: 1.67, acquisition: 11690000, additional: 1169000, total: 12859000});
    assert.equal(calculate(33, {price: 600000000}).rate, 1);
    assert.equal(calculate(33, {price: 900000000}).rate, 3);
    assert.equal(calculate(35, {precedingBase: 200000000}).total, 582000);
    assert.equal(calculate(36, {price: 1400000000}).total, 720000);
    assert.equal(calculate(36, {price: 3900000000, housing: 'three'}).calculated, 21600000);
    const brokerage = calculate(37, {amount: 10000000, rent: 350000, vatRate: 0});
    assert.equal(brokerage.basis, 34500000);
    assert.equal(brokerage.max, 172500);
    assert.equal(calculate(40, {noHouse: 180, dependents: 6, months: 179, spouse: 120}).total, 84);
});

test('delay interest counts inclusive dates and switches rates on the change date', () => {
    const answer = calculate(38, {deposit: 3650000, start: '2024-02-28', end: '2024-03-01', change: '2024-02-29'});
    assert.deepEqual(answer, {days: 3, interest: 2900, total: 3652900});
});

test('utility estimates apply the selected seasonal band and retain the 2026 Seoul example', () => {
    assert.equal(calculate(91).total, 70640);
    assert.equal(calculate(91, {season: 'summer'}).total, 59980);
    assert.equal(calculate(91, {kwh: 1001, season: 'winter'}).energy - calculate(91, {kwh: 1000, season: 'winter'}).energy, 736);
    assert.equal(calculate(92, {watts: 0}).extra, 0);
    assert.equal(calculate(94).total, 25680);
});
