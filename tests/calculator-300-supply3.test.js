'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../static/js/calculator-300-supply3.js');
const specs = require('../content/calculator_catalog_supply3.json');
const defaults = spec => Object.fromEntries(spec.fields.map(field => [field.id, String(field.value === 'today' ? '2026-12-01' : field.value)]));
const run = (id, overrides = {}) => globalThis.AgeCalc100[id]({...defaults(specs.find(spec => spec.id === id)), ...overrides});
const near = (actual, wanted) => assert.ok(Math.abs(actual - wanted) < 1e-9, `${actual} ≠ ${wanted}`);

test('all supply tools have six localized forms and produce their contracted default output', () => {
    const expectedLocales = ['en', 'es', 'ja', 'ko', 'pt-BR', 'zh-CN'];
    assert.deepEqual(specs.map(spec => spec.id), Array.from({length: 20}, (_, i) => i + 261));
    for (const spec of specs) {
        const localizations = [spec.title, spec.note, ...spec.fields.map(field => field.label),
            ...spec.results.map(result => result.label)];
        for (const copy of localizations) assert.deepEqual(Object.keys(copy).sort(), expectedLocales);
        const actual = run(spec.id);
        assert.deepEqual(Object.keys(actual).sort(), spec.results.map(result => result.id).sort());
        assert.ok(Object.values(actual).every(value => value === null || typeof value === 'string' || Number.isFinite(value)));
    }
});

test('dough calculations preserve batch totals and split flour and water in starter', () => {
    const baker = run(261);
    near(baker.flourScaled + baker.waterScaled + baker.saltScaled + baker.yeastScaled + baker.otherScaled, 1000);
    assert.deepEqual(run(263, {starterRatio: '1', flourRatio: '1', waterRatio: '1'}),
        {starter: 50, flour: 50, water: 50, total: 150});
    const dough = run(264);
    near(dough.flour + dough.water + dough.salt + dough.yeast + dough.oil, dough.total);
    assert.deepEqual(run(265), {yeastPct: 0.8, yeast: 6, factor: 1.5});
    const hydration = run(262, {target: '60'});
    assert.equal(hydration.totalFlour, 550);
    assert.equal(hydration.totalWater, 370);
    assert.equal(hydration.adjustment, -40);
});

test('coffee extraction, cooking concentration and chocolate blend respect mass balance', () => {
    assert.equal(run(267).yield, 20);
    assert.throws(() => run(267, {coffee: '2', drink: '100', tds: '30'}), RangeError);
    assert.deepEqual(run(268), {salt: 30, solution: 1000});
    assert.equal(run(268, {concentration: '0'}).salt, 0);
    assert.deepEqual(run(269), {aMass: 125, bMass: 125, cocoa: 150});
    assert.equal(run(269, {target: '40'}).aMass, 0);
    assert.throws(() => run(269, {target: '81'}), RangeError);
});

test('recipe cost scales each purchase, handles decimal commas, and rejects zero packages', () => {
    assert.deepEqual(run(270, {items: '1,5; 3; 5\n200; 1000; 4', extra: '0', servings: '2'}),
        {ingredientsCost: 3.3, total: 3.3, perServing: 1.65, count: 2});
    assert.throws(() => run(270, {items: '1;0;5'}), RangeError);
    assert.throws(() => run(270, {items: '5;4;2;1'}), RangeError);
});

test('loading applies uniform grid and payload limits and excludes empty pallet dimensions', () => {
    assert.equal(run(272, {length: '80', width: '60', height: '40', boxLength: '40', boxWidth: '60',
        boxHeight: '40', boxWeight: '2', payload: '100'}).estimate, 2);
    assert.equal(run(272, {payload: '30'}).estimate, 2);
    assert.equal(run(272, {boxHeight: '1000', boxLength: '1000', boxWidth: '1000'}).estimate, 0);
    assert.equal(run(273, {length: '0.3', width: '0.1', boxLength: '0.1', boxWidth: '0.1', payload: '0.3', boxWeight: '0.1'}).estimate, 3);
    assert.equal(run(273, {remainingHeight: '23.9'}).estimate, 0);
    near(run(274).volume, 0.72);
});

test('delivery date skips only selected closed days and preserves calendar-day mode', () => {
    const input = {start: '2026-12-18', prep: '1', early: '1', late: '3', holidays: '2026-12-21'};
    assert.deepEqual(run(275, input), {early: '2026-12-23', late: '2026-12-25', minDays: 2, maxDays: 4});
    assert.equal(run(275, {...input, days: 'calendar'}).early, '2026-12-20');
    assert.throws(() => run(275, {start: '2026-02-29'}), RangeError);
    assert.throws(() => run(275, {early: '4', late: '2'}), RangeError);
});

test('inventory cases verify safety stock, reorder threshold, EOQ and stock-turn timing', () => {
    assert.deepEqual(run(276, {demand: '0', demandSD: '0', lead: '0', leadSD: '0'}),
        {safety: 0, leadDemandSD: 0, reorder: 0});
    assert.equal(run(276).safety, 61);
    assert.throws(() => run(276, {lead: '0', leadSD: '1'}), RangeError);
    assert.equal(run(277).headroom, -21);
    assert.deepEqual(run(278), {quantity: 500, orders: 20, total: 1000});
    assert.deepEqual(run(279), {average: 45000, turnover: 4, days: 91.25});
    assert.equal(run(279, {salesCost: '0'}).days, null);
    assert.throws(() => run(279, {start: '0', end: '0'}), RangeError);
    assert.deepEqual(run(280, {weight: '0'}), {total: 280, perUnit: 4, perKg: null});
});
