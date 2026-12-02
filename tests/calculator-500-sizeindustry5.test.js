'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const definitions = require('../content/calculator_catalog_sizeindustry5.json');
require('../static/js/calculator-500-sizeindustry5.js');

const locales = ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN'];
const examples = {
    441: {electricityFactor: 0.4, drivingFactor: 0.2, gasFactor: 2},
    442: {factor: 2.3},
    443: {factor: 0.4},
    445: {rate: 0.2},
    446: {rate: 0.2},
    448: {capture: 80},
    449: {duty: 50},
    450: {price: 8},
};

function run(id, changes = {}, locale = 'en') {
    const spec = definitions.find(item => item.id === id);
    const defaults = Object.fromEntries(spec.fields.map(field => [field.id, String(field.value)]));
    return globalThis.AgeCalc100[id]({...defaults, ...examples[id], ...changes}, locale);
}

function near(actual, expected) {
    assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} ≠ ${expected}`);
}

test('all 30 calculators have six localized forms, distinct notes, aliases and visible example results', () => {
    assert.deepEqual(definitions.map(spec => spec.id), Array.from({length: 30}, (_, index) => 431 + index));
    for (const spec of definitions) {
        for (const texts of [spec.title, spec.note, ...spec.fields.map(field => field.label), ...spec.results.map(result => result.label)]) {
            assert.deepEqual(Object.keys(texts), locales, spec.slug);
            assert.ok(Object.values(texts).every(Boolean), spec.slug);
        }
        assert.ok(spec.aliases.length >= 2, spec.slug);
        assert.ok(Object.values(spec.note).every(value => value.length >= 30), spec.slug);
        for (const locale of locales) {
            const output = run(spec.id, {}, locale);
            const results = spec.results.map(result => output[result.id]).filter(value => value != null);
            assert.ok(results.length > 0, spec.slug);
            assert.ok(results.every(value => typeof value === 'string' || Number.isFinite(value)), spec.slug);
        }
    }
    for (const locale of locales) {
        assert.equal(new Set(definitions.map(spec => spec.note[locale])).size, 30);
    }
});

test('published clothing, shoe, hat, bra and ring charts preserve overlaps and bounds', () => {
    assert.deepEqual(run(431, {system: 'eu', size: '42,5'}), {usMen: '9', usWomen: '10.5', uk: '8', eu: '42.5', kr: '270', jp: '27'});
    assert.equal(run(431, {system: 'eu', size: '42,5'}, 'pt-BR').usWomen, '10,5');
    assert.equal(run(431, {system: 'kr', size: 235}).usMen, '4.5 / 5');
    assert.throws(() => run(431, {system: 'eu', size: 41.5}), RangeError);
    assert.equal(run(432, {system: 'us', size: '0'}).alpha, 'XXS / XS');
    assert.equal(run(432, {system: 'kr', size: '７５'}).eu, '40–42');
    assert.equal(run(432, {system: 'us', size: '20W'}).alpha, '1X');
    assert.equal(run(432, {system: 'us', size: '20W'}).kr, null);
    assert.equal(run(434, {measure: 'diameter', value: 16.66}).kr, 12);
    assert.equal(run(434, {measure: 'circumference', value: 54}).us, 7);
    assert.equal(run(434, {measure: 'diameter', value: 22}).eu, null);
    assert.throws(() => run(434, {measure: 'circumference', value: 43}), RangeError);
    assert.equal(run(435, {unit: 'in', underbust: 34, bust: 37}).size, '34C');
    assert.throws(() => run(435, {unit: 'in', underbust: 34, bust: 33}), RangeError);
    assert.equal(run(436, {unit: 'cm', head: 55.8}).hat, '7');
    assert.equal(run(436, {unit: 'cm', head: 56}).hat, '7 1/8');
    assert.equal(run(436, {unit: 'cm', head: 63.5}).hat, '8');
    assert.equal(run(436, {unit: 'in', head: 22}).hat, '7');
    assert.equal(run(436, {unit: 'in', head: 22.375}).hat, '7 1/8');
    assert.equal(run(436, {unit: 'in', head: 25}).hat, '8');
    assert.throws(() => run(436, {unit: 'cm', head: 55.7}), RangeError);
    assert.throws(() => run(436, {unit: 'cm', head: 64}), RangeError);
    assert.throws(() => run(436, {unit: 'in', head: 21.9}), RangeError);
    assert.throws(() => run(436, {unit: 'in', head: 25.01}), RangeError);
});

test('measurement guides keep label dimensions, physical dimensions and costs separate', () => {
    near(run(433, {unit: 'in', waist: '３２'}).centimeters, 81.28);
    near(run(433, {unit: 'cm', waist: '81,28'}).inches, 32);
    assert.throws(() => run(433, {waist: '1,234.56'}), RangeError);
    assert.deepEqual(run(437, {method: 'waist', value: 82, allowance: 3}), {target: 85, inches: 85 / 2.54});
    assert.equal(run(437, {method: 'belt', value: 82, allowance: 3}).target, 82);
    assert.deepEqual(run(438, {wrist: 170, width: 55, watch: 47}), {
        wristInches: 170 / 25.4, faceRatio: 47 / 55 * 100, clearance: 8,
    });
    assert.ok(run(439, {neck: 45, chain: 40, unit: 'cm'}).clearance < 0);
    assert.equal(run(440, {price: 100, care: 10, resale: 30, wears: 20}).perWear, 4);
    assert.throws(() => run(440, {wears: 1.5}), RangeError);
});

test('emissions and utilities require applicable coefficients and preserve signed differences', () => {
    for (const [id, inputs] of Object.entries(examples)) {
        const fields = definitions.find(spec => spec.id === Number(id)).fields;
        for (const key of Object.keys(inputs)) {
            assert.equal(fields.find(field => field.id === key).value, '', `${id} ${key}`);
        }
    }
    assert.equal(run(441, {electricity: 100, driving: 50, gas: 20}).total, 90);
    assert.throws(() => run(441, {electricity: 1, electricityFactor: ''}), RangeError);
    assert.equal(run(441, {electricity: 0, electricityFactor: ''}).electricityCO2, 0);
    assert.throws(() => run(443, {factor: ''}), RangeError);
    assert.equal(run(442, {distance: 100, consumption: 8, factor: 2.5}).emissions, 20);
    assert.equal(run(444, {flow: 8, minutes: 10, showers: 5}).total, 400);
    near(run(445, {oldWatts: 60, newWatts: 10, count: 2, hours: 5, days: 100, rate: 0.2}).savedEnergy, 50);
    assert.ok(run(446, {before: 150, after: 200}).savedCost < 0);
    assert.equal(run(447, {cost: 1000, incentive: 200, benefit: 300, operating: 100}).years, 4);
    assert.equal(run(447, {cost: 1000, incentive: 200, benefit: 100, operating: 100}).years, null);
    assert.equal(run(448, {rain: 20, area: 50, capture: 80, storage: 600}).stored, 600);
    assert.equal(run(449, {power: 2, duty: 50, hours: 10, days: 20, rate: ''}).energy, 200);
    assert.equal(run(450, {weight: 2, price: 5, weeks: 52}).cost, 520);
});

test('manufacturing tools use compatible counts, period lengths and per-machine complete cycles', () => {
    near(run(451, {planned: 480, stopped: 60, ideal: 1, total: 19200, good: 18000}).oee, 62.5);
    assert.equal(run(451, {planned: 480, stopped: 480, total: 0, good: 0}).oee, 0);
    assert.throws(() => run(451, {planned: 1, stopped: 0, ideal: 1, total: 61, good: 60}), RangeError);
    assert.throws(() => run(452, {inspected: 0, defective: 0}), RangeError);
    assert.equal(run(453, {inspected: 20000, defective: 25}).ppm, 1250);
    assert.equal(run(454, {minutes: 420, demand: 420}).seconds, 60);
    assert.throws(() => run(454, {demand: 0}), RangeError);
    assert.equal(run(455, {minutes: 15, units: 30}).seconds, 30);
    assert.equal(run(456, {minutes: 1, uptime: 100, cycle: 40, machines: 2, perCycle: 3, yieldRate: 100}).gross, 6);
    assert.equal(run(457, {available: 8, operating: 6}).utilization, 75);
    assert.throws(() => run(457, {available: 8, operating: 9}), RangeError);
    assert.equal(run(458, {input: 500, good: 450}).yieldRate, 90);
    assert.throws(() => run(458, {input: 500, good: 501}), RangeError);
});

test('metal mass uses millimeters and material density, and rejects a solid or inverted pipe', () => {
    near(run(459, {length: 2000, width: 1000, thickness: 5, density: 7850, count: 2}).mass, 157);
    near(run(460, {diameter: 50, thickness: 3, length: 2000, density: 7850, count: 4}).perMeter, Math.PI * 3 * (50 - 3) * 7850 / 1e6);
    assert.throws(() => run(460, {diameter: 50, thickness: 25}), RangeError);
});
