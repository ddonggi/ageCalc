'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const catalog = require('../content/calculator_catalog_finbuild5.json');
require('../static/js/calculator-500-finbuild5.js');
const calculators = globalThis.AgeCalc100;
const locales = ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN'];

function run(id, changes = {}, locale = 'en') {
    const spec = catalog.find(item => item.id === id);
    const defaults = Object.fromEntries(spec.fields.map(field => [field.id, String(
        typeof field.value === 'object' ? field.value[locale] : field.value
    )]));
    return calculators[id]({...defaults, ...changes}, locale);
}

function close(actual, expected) {
    assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);
}

test('461–480 expose localized inputs, outputs, and executable defaults', () => {
    assert.deepEqual(catalog.map(item => item.id), Array.from({length: 20}, (_, index) => 461 + index));
    for (const item of catalog) {
        assert.ok(item.aliases.length >= 2);
        for (const labels of [item.title, item.note, ...item.fields.map(field => field.label),
            ...item.results.map(result => result.label)]) {
            assert.deepEqual(Object.keys(labels), locales);
            assert.ok(Object.values(labels).every(Boolean));
        }
        for (const locale of locales) {
            const result = run(item.id, {}, locale);
            assert.deepEqual(Object.keys(result).sort(), item.results.map(row => row.id).sort(), item.slug);
            assert.ok(Object.values(result).some(value => Number.isFinite(value)), item.slug);
            assert.ok(Object.values(result).every(value => value === null || typeof value === 'string'
                || Number.isFinite(value)), item.slug);
        }
    }
});

test('NPV includes cash at time zero and compounds future flows at their period index', () => {
    const answer = run(461, {flows: '-100; 110; 121', rate: '10'});
    close(answer.npv, 100);
    close(answer.presentValue, 200);
    assert.equal(run(461, {flows: '-100\n0\n120', rate: '0'}).npv, 20);
    assert.throws(() => run(461, {flows: '-100,,120'}), RangeError);
    assert.throws(() => run(461, {flows: '-100; 1e309'}), RangeError);
    assert.throws(() => run(461, {rate: '-100'}), RangeError);
});

test('IRR preserves periodic root, handles negative rates and surfaces ambiguity and bounds', () => {
    close(run(462, {flows: '-100; 110'}).irr, 10);
    close(run(462, {flows: '-100; 80'}).irr, -20);
    close(run(462, {flows: '-100; 0; 121'}).irr, 10);
    close(run(462, {flows: '-100; -100; 0; 200'}).irr, 0);
    const ambiguous = run(462, {flows: '-100; 230; -132'});
    assert.equal(ambiguous.irr, null);
    assert.match(ambiguous.status, /sign/);
    assert.notEqual(run(462, {flows: '-100; -10'}).status, ambiguous.status);
    assert.match(run(462, {flows: '-1; 102'}).status, /range/);
    assert.equal(run(462, {flows: '-1; 101'}).irr, 10000);
    assert.equal(run(462, {flows: '-3; 0.0003'}).irr, -99.99);
    assert.match(run(462, {flows: '-3; 0.0002999'}).status, /range/);
    close(run(462, {flows: ['-100', '110', ...Array(59).fill('0')].join(';')}).irr, 10);
    for (const locale of ['ko-KR', 'ja-JP', 'es', 'pt-BR', 'zh-CN']) {
        assert.notEqual(run(462, {flows: '-100; 230; -132'}, locale).status, ambiguous.status);
    }
});

test('ROI, payback and business ratios preserve signed earnings and reject undefined ratios', () => {
    assert.deepEqual(run(463, {cost: '100', proceeds: '40'}), {profit: -60, roi: -60});
    assert.throws(() => run(463, {cost: '0'}), RangeError);
    assert.deepEqual(run(464, {cost: '100', flows: '25; -5; 100'}), {
        payback: 2.8, shortfall: 0, status: null,
    });
    assert.deepEqual(run(464, {cost: '100', flows: '25; 75; -100'}), {
        payback: 2, shortfall: 0, status: null,
    });
    assert.equal(run(464, {cost: '100', flows: '25; 10'}).shortfall, 65);
    close(run(464, {cost: '0.15', flows: '0,05; 0,10'}, 'es').payback, 2);
    assert.deepEqual(run(465, {income: '-20', opening: '100', closing: '300'}), {average: 200, roe: -10});
    assert.throws(() => run(465, {opening: '-50', closing: '50'}), RangeError);
    assert.deepEqual(run(466, {income: '10', opening: '200', closing: '300'}), {average: 250, roa: 4});
    assert.equal(run(467, {price: '50', eps: '5'}).per, 10);
    assert.throws(() => run(467, {eps: '-1'}), RangeError);
    assert.equal(run(468, {price: '50', book: '25'}).pbr, 2);
    assert.throws(() => run(468, {book: '0'}), RangeError);
    assert.deepEqual(run(469, {income: '100', preference: '120', shares: '50'}), {ordinary: -20, eps: -0.4});
    assert.deepEqual(run(470, {income: '50', interest: '-10', taxes: '10', depreciation: '30',
        amortization: '20', revenue: '500'}), {ebitda: 100, margin: 20});
});

test('bulk materials and lumber use volume, density, allowance and unit conversions', () => {
    assert.deepEqual(run(471, {area: '10', depth: '10', density: '1500', extra: '20'}),
        {volume: 1.2, mass: 1800, tonnes: 1.8});
    assert.deepEqual(run(472, {area: '10', depth: '5', density: '1600', extra: '0'}),
        {volume: 0.5, mass: 800, tonnes: 0.8});
    const lumber = run(473, {length: '3', width: '100', thickness: '50', count: '10'});
    close(lumber.volume, 0.15);
    close(lumber.liters, 150);
    close(lumber.boardFeet, 0.15 / 0.002359737216);
});

test('deck, fence, drywall, and insulation round purchases after calculating need', () => {
    assert.deepEqual(run(474, {length: '3', width: '1.015', boardLength: '3', boardWidth: '250',
        gap: '5', extra: '10'}), {rows: 4, base: 4, boards: 5});
    assert.deepEqual(run(475, {length: '10', spacing: '3', railsPerBay: '2'}),
        {bays: 4, posts: 5, railPieces: 8, actualSpacing: 2.5});
    assert.deepEqual(run(476, {area: '30', openings: '5', layers: '2', boardLength: '2.5',
        boardWidth: '1', extra: '10'}), {net: 50, order: 55, boards: 22});
    assert.throws(() => run(476, {area: '10', openings: '11'}), RangeError);
    assert.deepEqual(run(477, {area: '30', openings: '5', layers: '2', packArea: '20', extra: '0'}),
        {net: 50, order: 50, packs: 3});
});

test('grout subtracts tile area, silicone uses joint cross-section, and epoxy ratios sum to mixed volume', () => {
    const grout = run(478, {area: '1', tileLength: '100', tileWidth: '100', jointWidth: '10',
        jointDepth: '10', density: '2', packWeight: '1', extra: '0'});
    close(grout.volume, 10 * (1 - 10000 / 12100));
    close(grout.mass, grout.volume * 2);
    assert.equal(grout.packs, 4);
    assert.deepEqual(run(479, {length: '10', jointWidth: '5', jointDepth: '6', extra: '0',
        cartridge: '300'}), {volume: 300, cartridges: 1, coverage: 10});
    assert.deepEqual(run(480, {area: '2', thickness: '3', resinParts: '2', hardenerParts: '1',
        extra: '0'}), {mixed: 6, resin: 4, hardener: 2});
});
