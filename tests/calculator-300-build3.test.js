const test = require('node:test');
const assert = require('node:assert/strict');
const tools = require('../content/calculator_catalog_build3.json');
require('../static/js/calculator-300-build3.js');

const byId = new Map(tools.map(tool => [tool.id, tool]));
const locales = ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN'];
const calculate = (id, overrides = {}, locale = 'en') => {
    const fields = byId.get(id).fields;
    const values = Object.fromEntries(fields.map(({id: field, value}) => [field, String(value)]));
    return globalThis.AgeCalc100[id]({...values, ...overrides}, locale);
};

function close(actual, expected, precision = 1e-10) {
    assert.ok(Math.abs(actual - expected) < precision, `${actual} was not near ${expected}`);
}

test('all 30 pages have localized copy and finite example outputs in six locales', () => {
    assert.deepEqual([...byId.keys()], [
        ...Array.from({length: 10}, (_, offset) => 201 + offset),
        ...Array.from({length: 20}, (_, offset) => 231 + offset),
    ]);
    for (const tool of tools) {
        assert.deepEqual(Object.keys(tool.title), locales);
        assert.deepEqual(Object.keys(tool.note), locales);
        for (const field of tool.fields) {
            assert.deepEqual(Object.keys(field.label), locales);
            for (const option of field.options ?? []) assert.deepEqual(Object.keys(option.label), locales);
        }
        for (const locale of locales) {
            const result = calculate(tool.id, {}, locale);
            assert.deepEqual(Object.keys(result).sort(), tool.results.map(val => val.id).sort(), String(tool.id));
            for (const [id, value] of Object.entries(result)) {
                assert.ok(Number.isFinite(value) || (typeof value === 'string' && value), `${tool.id} ${locale} ${id}`);
            }
        }
    }
});

test('paint, patterned strips, tile boxes, flooring and masonry quantities', () => {
    close(calculate(201).area, 30.6);
    assert.equal(calculate(201).cans, 2);
    close(calculate(201, {ceiling: 'yes'}).area, 42.6);
    assert.throws(() => calculate(201, {openings: '34'}), RangeError);
    assert.equal(calculate(202).cut, 2.56);
    assert.equal(calculate(202).rolls, 10);
    assert.throws(() => calculate(202, {rollLength: '2'}), RangeError);
    assert.deepEqual(calculate(203, {area: '1.08', extra: '0'}), {
        purchaseArea: 1.08, units: 3, packs: 1, purchased: 4,
    });
    assert.equal(calculate(204).packs, 8);
    close(calculate(205).volume, 1.44);
    assert.equal(calculate(205).bags, 126);
    assert.equal(calculate(206).cementKg, 180);
    assert.deepEqual(calculate(207, {openings: '9.6'}), {area: 0, units: 0, order: 0});
});

test('stair and roof geometry and rotated furniture fit', () => {
    assert.equal(calculate(208).risers, 15);
    assert.equal(calculate(208).treads, 14);
    assert.equal(calculate(208).actual, 18);
    assert.equal(calculate(208).depth, 25);
    assert.equal(calculate(209, {rise:'0'}).angle, 0);
    assert.equal(calculate(209).pitch12, 4.5);
    assert.equal(calculate(210).direct, 'Fits');
    assert.equal(calculate(210).turned, 'Insufficient space');
    assert.equal(calculate(210, {}, 'ja').direct, '配置可能');
});

test('mechanics preserve signs and handle zero and axis boundaries', () => {
    assert.equal(calculate(231, {acceleration:'-2'}).force, -10);
    assert.equal(calculate(232).energy, 25);
    assert.ok(calculate(233, {height:'-2'}).energy < 0);
    assert.equal(calculate(234).momentum, -12);
    assert.equal(calculate(235).acceleration, 4);
    assert.equal(calculate(236, {height:'0'}).time, 0);
    close(calculate(237, {speed:'10',angle:'45'}).distance, 100 / 9.80665);
    assert.equal(calculate(238, {angle:'180'}).torque, 0);
    assert.equal(calculate(238).torque, 7.5);
    assert.equal(calculate(239).kilopascals, 50);
    close(calculate(240).force, 29.41995);
});

test('resistor bands, series/parallel, voltage drop, power factor and horsepower', () => {
    assert.deepEqual(calculate(241), {ohms: 1000, tolerance: 5, low: 950, high: 1050});
    assert.equal(calculate(241, {first:'red', second:'orange', third:'violet', multiplier:'black'}).ohms, 237);
    assert.deepEqual(calculate(242, {values:'2,5; 2,5'}, 'pt-BR'), {series:5,parallel:1.25,count:2});
    assert.throws(() => calculate(242, {values:'0; 12'}), RangeError);
    close(calculate(243, {circuit:'dc'}).drop, 4.44);
    close(calculate(243, {circuit:'three',pf:'1'}).drop, Math.sqrt(3) * 2.22);
    assert.equal(calculate(244).reactive, 6);
    assert.throws(() => calculate(244, {real:'11'}), RangeError);
    close(calculate(245, {value:'1',unit:'hp'}).kw, .74569987158227);
});

test('energy yield, panel sizing, inverter ratings and battery math', () => {
    close(calculate(246).daily, 9.84);
    assert.equal(calculate(247).panels, 8);
    assert.equal(calculate(248).peakVA, 1800);
    close(calculate(249).minutes, 70 / 18 * 60);
    assert.throws(() => calculate(249, {start:'95'}), RangeError);
    assert.deepEqual(calculate(250), {voltage:12.8, capacity:20, energy:256, units:8});
});
