'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const catalog = require('../content/calculator_catalog_body2.json');
require('../static/js/calculator-200-body2.js');

const locales = ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN'];
function calculate(id, overrides = {}, locale = 'en') {
    const spec = catalog.find(item => item.id === id);
    const fields = Object.fromEntries(spec.fields.map(field => [field.id, String(field.value ?? '')]));
    return globalThis.AgeCalc100[id]({...fields, ...overrides}, locale);
}

test('22 pages provide input, output and note text in all six languages', () => {
    assert.deepEqual(catalog.map(entry => entry.id), [
        ...Array.from({length: 20}, (_, index) => 161 + index), 198, 199,
    ]);
    for (const spec of catalog) {
        const copies = [spec.title, spec.note];
        for (const field of spec.fields) {
            copies.push(field.label, ...(field.options || []).map(option => option.label));
        }
        copies.push(...spec.results.map(result => result.label));
        if (spec.schedule) copies.push(spec.schedule.heading, ...spec.schedule.columns);
        for (const locale of locales) {
            assert.ok(copies.every(copy => typeof copy[locale] === 'string' && copy[locale].trim()), spec.slug + ' ' + locale);
            const sample = calculate(spec.id, {}, locale);
            const expected = spec.results.map(field => field.id);
            if (spec.schedule) expected.push(spec.schedule.id);
            assert.deepEqual(Object.keys(sample).sort(), expected.sort());
            assert.ok(Object.values(sample).every(value => Number.isFinite(value) ||
                (typeof value === 'string' && value.length) || Array.isArray(value)), spec.slug);
        }
    }
});

test('waist ratios and fat-free mass use the entered measurements', () => {
    assert.deepEqual(calculate(161, {waist: '85', height: '170'}), {ratio: 0.5, percent: 50});
    assert.equal(calculate(162, {waist: '90', hip: '100'}).ratio, 0.9);
    assert.deepEqual(calculate(163, {weight: '75', fat: '20'}), {lean: 60, fat: 15});
    assert.deepEqual(calculate(164, {weight: '100', fat: '20', height: '200'}), {lean: 80, ffmi: 20});
    assert.deepEqual(calculate(165, {weight: '80', fat: '25', goal: '20'}), {lean: 60, target: 75, change: 5});
    assert.throws(() => calculate(165, {fat: '20', goal: '25'}), RangeError);
});

test('pregnancy uses pre-pregnancy BMI thresholds and rejects unsupported range', () => {
    assert.deepEqual(calculate(166, {height: '200', weight: '100', current: '104'}),
        {bmi: 25, gained: 4, lower: 6.8, upper: 11.3});
    assert.equal(calculate(166, {height: '200', weight: '120', current: '127'}).upper, 9.1);
    assert.throws(() => calculate(166, {height: '150', weight: '96'}), RangeError);
});

test('WHO medians, posture correction and growth tail formatting', () => {
    const medians = {weightPercentile: 50, weightZ: 0, staturePercentile: 50, statureZ: 0};
    assert.deepEqual(calculate(167, {sex: 'boy', age: '0', height: '49.8842',
        posture: 'recumbent', weight: '3.3464'}), medians);
    assert.deepEqual(calculate(167, {sex: 'boy', age: '24', height: '87.8161',
        posture: 'recumbent', weight: '12.1515'}), medians);
    assert.deepEqual(calculate(167, {sex: 'girl', age: '60', height: '109.4233',
        posture: 'standing', weight: '18.2193'}), medians);
    assert.equal(calculate(167, {weight: '5'}, 'es').weightPercentile, '<0,1');
    assert.throws(() => calculate(167, {age: '61'}), RangeError);
    assert.throws(() => calculate(167, {weight: '0.5'}), RangeError);
    assert.throws(() => calculate(167, {age: '0', height: '140', weight: '70'}), RangeError);
});

test('alcohol uses amount scenarios only, and caffeine differs by reference group', () => {
    assert.deepEqual(calculate(168, {volume: '0'}), {alcohol: 0, lower: 0, upper: 0});
    assert.deepEqual(calculate(168), {alcohol: 13, lower: 0.027, upper: 0.034});
    assert.deepEqual(calculate(169, {reference: 'pregnancy', coffee: '220'}),
        {total: 260, reference: 200, above: 60});
    assert.deepEqual(calculate(170), {average: 7.36, shortfall: 5.5, under: 4});
});

test('race projection, cycling estimates, pace and training tables stay consistent', () => {
    assert.deepEqual(calculate(171, {distance: '42.195', time: '180'}), {marathon: '3:00:00', pace: '4:16'});
    assert.deepEqual(calculate(172, {steps: '100', time: '1', distance: '0.1'}),
        {cadence: 100, step: 1, pace: '10:00'});
    assert.equal(calculate(173).vdot, 38.3);
    const power = calculate(174, {speed: '30'}).watts;
    assert.equal(calculate(174, {target: String(power)}).estimatedSpeed, 30);
    assert.ok(calculate(174, {target: '200', grade: '7'}).estimatedSpeed < 15);
    assert.deepEqual(calculate(175, {front: '40', rear: '20', wheel: '2000', cadence: '60'}),
        {ratio: 2, advance: 4, speed: 14.4});
    assert.deepEqual(calculate(176), {pace: '2:00', target: '30:00'});
    const intensity = calculate(177, {maximum: '110', percent: '75', increment: '5'});
    assert.equal(intensity.exact, 82.5);
    assert.equal(intensity.rounded, 85);
    assert.deepEqual(intensity.schedule.find(row => row[0] === 75), [75, 82.5, 85]);
    assert.equal(calculate(178).score, 307.21);
});

test('interval rests and walking modes model the intended schedule', () => {
    assert.deepEqual(calculate(179), {total: '4:00', work: '2:40', recovery: '1:20'});
    assert.deepEqual(calculate(179, {sets: '2', rounds: '2', finalRest: 'no'}),
        {total: '2:40', work: '1:20', recovery: '1:20'});
    assert.equal(calculate(180, {mode: 'distance', distance: '5', steps: '', step: ''}).total, '1:00:00');
    assert.throws(() => calculate(180, {mode: 'steps', steps: ''}), RangeError);
});

test('pet serving math and ideal-weight boundaries keep user inputs separate', () => {
    assert.deepEqual(calculate(198), {daily: 100, meal: 50, rationEnergy: 370, rer: 393.6});
    assert.throws(() => calculate(198, {daily: '400', treats: '400'}), RangeError);
    assert.deepEqual(calculate(199), {bcs: 7, estimate: 10, difference: 2, excess: 20});
    assert.deepEqual(calculate(199, {weight: '7', bcs: '3'}), {bcs: 3, estimate: null, difference: null, excess: null});
    assert.equal(calculate(199, {weight: '7', bcs: '3', target: '9'}).difference, -2);
});
