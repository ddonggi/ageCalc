'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
require('../static/js/calculator-300-math3.js');
const specs = require('../content/calculator_catalog_math3.json');
const engine = globalThis.AgeCalc100;
const near = (actual, expected, tolerance = 1e-8) => {
    assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} not within ${tolerance} of ${expected}`);
};

function calculate(id, overrides = {}, locale = 'en') {
    const spec = specs.find(item => item.id === id);
    const defaults = Object.fromEntries(spec.fields.map(field => [field.id, String(field.value)]));
    return engine[id]({...defaults, ...overrides}, locale);
}

test('all 30 tools return valid supported results in all six languages', () => {
    const ids = [...Array.from({length: 20}, (_, i) => 211 + i), ...Array.from({length: 10}, (_, i) => 251 + i)];
    assert.deepEqual(specs.map(item => item.id), ids);
    assert.equal(new Set(specs.map(item => item.slug)).size, 30);
    for (const item of specs) {
        const resultKeys = item.results.map(result => result.id);
        for (const locale of ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN']) {
            assert.ok(item.title[locale] && item.note[locale], `${item.id} ${locale}`);
            for (const field of item.fields) {
                assert.ok(field.label[locale], `${item.id} ${field.id} ${locale}`);
                for (const option of field.options || []) assert.ok(option.label[locale]);
            }
            for (const result of item.results) assert.ok(result.label[locale], `${item.id} ${result.id} ${locale}`);
            const results = calculate(item.id, {}, locale);
            assert.ok(Object.entries(results).every(([key, value]) =>
                resultKeys.includes(key) && (Number.isFinite(value) || typeof value === 'string')), item.id);
            assert.ok(Object.keys(results).length);
        }
    }
});

test('geometry expressions, reverse Pythagoras, vertical and degenerate lines', () => {
    assert.deepEqual(calculate(211, {width: '3', height: '4'}), {area: 12, perimeter: 14, diagonal: 5});
    assert.deepEqual(calculate(212), {area: 32, mean: 8});
    near(calculate(213).volume, 45 * Math.PI);
    near(calculate(214).volume, 36 * Math.PI);
    near(calculate(215).volume, 12 * Math.PI);
    near(calculate(216, {mode: 'leg', first: '5', second: '4'}).leg, 3);
    assert.throws(() => calculate(216, {mode: 'leg', first: '4', second: '4'}), RangeError);
    assert.deepEqual(calculate(217, {angle: '90'}), {sine: 1, cosine: 0, tangent: '—'});
    assert.equal(calculate(218, {x1: '3'}).slope, '—');
    assert.throws(() => calculate(218, {x1: '3', y1: '4'}), RangeError);
    assert.deepEqual(calculate(219), {distance: 5, midpointX: 1.5, midpointY: 2});
    assert.throws(() => calculate(220, {base: '1'}), RangeError);
});

test('known population sigma interval, finite survey population, correlation and least squares', () => {
    near(calculate(221).percentile, 84.1344746068543, 1e-6);
    near(calculate(222).lower, 48.04003601546);
    assert.deepEqual(calculate(223), {required: 385, unlimited: 385});
    assert.deepEqual(calculate(223, {population: '1000'}), {required: 278, unlimited: 385});
    near(calculate(224, {x: '1,5; 2,5;3,5', y: '3;5;7'}, 'pt-BR').r, 1);
    assert.throws(() => calculate(224, {x: '1;1;1;1'}), RangeError);
    assert.throws(() => calculate(225, {x: '1;1;1;1'}), RangeError);
    assert.deepEqual(calculate(225, {x: '1;2;3', y: '5;5;5'}), {slope: 0, intercept: 5, rsq: '—', prediction: 5});
    assert.deepEqual(calculate(226, {data: '1; 2; 3; 4'}), {minimum:1,q1:1.75,median:2.5,q3:3.25,maximum:4,iqr:1.5});
    assert.equal(calculate(227).outliers, '21');
    assert.equal(calculate(227, {data: '5;5;5;5'}).count, 0);
});

test('inclusive binomial intervals, normal tails and sparse A/B cells', () => {
    const fair = calculate(228, {trials: '4', chance: '50', low: '1', high: '2'});
    near(fair.range, 62.5);
    near(fair.atMost, 68.75);
    near(fair.atLeast, 93.75);
    assert.deepEqual(calculate(228, {chance: '0'}), {range: 0, atMost: 100, atLeast: 0});
    const extreme = calculate(228, {trials: '2000', chance: '99.9999', low: '2000', high: '2000'});
    near(extreme.range, (0.999999 ** 2000) * 100);
    near(calculate(229).between, 68.26894921370858, 1e-8);
    assert.ok(calculate(229, {low: '220', high: '235'}).between > 0);
    assert.ok(calculate(229, {low: '99.9999999999', high: '100.0000000001'}).between > 0);
    assert.ok(calculate(229, {mean: '0', deviation: '1', low: '.9999999999', high: '1.0000000001'}).between > 0);
    near(calculate(230).z, 2.4303944019331976, 1e-6);
    near(calculate(230).p, 1.5082400371376992, 1e-6);
    near(calculate(230, {countB: '100'}).p, 100);
    const sparse = calculate(230, {countA: '0'}, 'ko');
    assert.equal(sparse.status, '표본 부족');
    assert.equal(sparse.p, undefined);
    assert.throws(() => calculate(230, {countA: '1001'}), RangeError);
});

test('rectilinear optics, hyperfocal limits, and exposure stops', () => {
    near(calculate(251).horizontal, 39.597752709049864);
    assert.deepEqual(calculate(252, {width: '36', height: '24', focal: '50'}), {crop: 1, equivalent: 50});
    const {hyperfocal, near: nearLimit} = calculate(254);
    near(nearLimit, hyperfocal / 2);
    const dof = calculate(253, {subject: String(hyperfocal)});
    near(dof.near, nearLimit);
    assert.equal(dof.far, '∞');
    assert.throws(() => calculate(253, {subject: '0.01'}), RangeError);
    assert.deepEqual(calculate(255, {aperture: '8', denominator: '128'}), {ev: 13, ev100: 12, seconds: 1 / 128});
    near(calculate(256, {denominator: '250', stops: '1'}).denominator, 125);
});

test('video rational frame rates, audio budget, print dimensions and raw WCAG thresholds', () => {
    near(calculate(257, {amount: '30000', rate: '29.97'}).seconds, 1001);
    near(calculate(257, {mode: 'seconds', amount: '1001', rate: '29.97'}).frames, 30000);
    assert.throws(() => calculate(257, {amount: '0.5'}), RangeError);
    near(calculate(258, {size: '1', duration: '1', overhead: '0', audio: '1000'}).video, 7);
    assert.throws(() => calculate(258, {size: '1', duration: '1', overhead: '1', audio: '8000'}), RangeError);
    assert.deepEqual(calculate(259, {width:'3000', height:'1500', ppi:'300'}), {
        widthIn: 10, heightIn: 5, widthCm: 25.4, heightCm: 12.7,
    });
    assert.equal(calculate(260, {foreground: '#fff', background: '#000'}).ratio, 21);
    const close = calculate(260, {foreground: '#777', background: '#fff'});
    assert.equal(close.normalAA, 'Below threshold');
    assert.equal(close.largeAA, 'Meets threshold');
    assert.throws(() => calculate(260, {foreground: '#0008'}), RangeError);
});
