'use strict';

const assert = require('node:assert/strict');
const {webcrypto} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const {runInNewContext} = require('node:vm');
const catalog = require('../content/calculator_catalog_lifehealth5.json');

globalThis.crypto ??= webcrypto;
const vendor = readFileSync(join(__dirname, '../static/js/vendor/nayuki-qrcodegen.js'), 'utf8');
globalThis.qrcodegen = runInNewContext(vendor + '\nqrcodegen;');
require('../static/js/calculator-500-lifehealth5.js');

const locales = ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN'];

function run(id, changes = {}, locale = 'en') {
    const item = catalog.find(entry => entry.id === id);
    const defaults = Object.fromEntries(item.fields.map(field =>
        [field.id, String(typeof field.value === 'object' ? field.value[locale] : field.value)]));
    return globalThis.AgeCalc100[id]({...defaults, ...changes});
}

test('481–500 provide all localized defaults and declared results', () => {
    assert.deepEqual(catalog.map(item => item.id), Array.from({length: 20}, (_, i) => 481 + i));
    for (const item of catalog) {
        for (const locale of locales) {
            assert.ok(item.title[locale] && item.note[locale]);
            const result = run(item.id, {}, locale);
            for (const output of item.results) {
                assert.ok(output.label[locale]);
                assert.ok(Number.isFinite(result[output.id]) || typeof result[output.id] === 'string', item.slug);
            }
        }
    }
});

test('draws, teams and passwords respect the selected rules', () => {
    const draw = run(481, {minimum: '1', maximum: '6', count: '6', mode: 'unique'});
    assert.deepEqual(draw.draw.split(', ').sort(), ['1', '2', '3', '4', '5', '6']);
    assert.throws(() => run(481, {minimum: '1', maximum: '2', count: '3', mode: 'unique'}), RangeError);
    const teams = run(483, {names: 'A\nB\nC\nD\nE', count: '2'}).draw;
    assert.deepEqual(teams.match(/[A-E]/g).sort(), ['A', 'B', 'C', 'D', 'E']);
    const {password} = run(484, {length: '24', symbols: 'yes'});
    assert.equal(password.length, 24);
    for (const group of [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/]) assert.match(password, group);
});

test('QR encodes UTF-8 bytes and EAN-13 validates and draws its check digit', () => {
    const qr = run(485, {text: '한글', correction: 'M'});
    assert.equal(qr.bytes, 6);
    assert.equal(qr.modules, 21);
    assert.deepEqual(qr.graphic.matrix[0].slice(0, 7), Array(7).fill(true));
    const ean = run(486, {code: '400638133393'});
    assert.equal(ean.code, '4006381333931');
    assert.equal(ean.check, 1);
    assert.equal(ean.graphic.bars.length, 95);
    assert.equal(ean.graphic.bars.slice(45, 50), '01010');
    assert.throws(() => run(486, {code: '4006381333932'}), RangeError);
});

test('timers calculate elapsed and alternating intervals', () => {
    assert.equal(run(487).duration, 0);
    assert.equal(run(488, {minutes: '1', seconds: '2'}).duration, 62);
    assert.throws(() => run(488, {minutes: '0', seconds: '0'}), RangeError);
    assert.deepEqual(run(489, {work: '25', rest: '5', cycles: '4'}).clock,
        {duration: 6900, work: 1500, rest: 300, cycles: 4});
});

test('health estimates use units and reject inconsistent ranges', () => {
    assert.deepEqual(run(491, {bed: '480', sleep: '432'}), {efficiency: 90, awake: 48});
    assert.throws(() => run(491, {bed: '480', sleep: '500'}), RangeError);
    assert.equal(run(492, {steps: '8000', stride: '75'}).km, 6);
    assert.deepEqual(run(495, {value: '5', unit: 'salt'}), {sodium: 2000, salt: 5});
    assert.equal(run(496, {value: '108', unit: 'mg'}).mmol, 6);
    assert.deepEqual(run(497, {systolic: '120', diastolic: '75'}), {map: 90, pulse: 45});
    assert.throws(() => run(497, {systolic: '70', diastolic: '90'}), RangeError);
    assert.equal(run(498, {height: '180', weight: '80'}).area, 2);
    assert.throws(() => run(500, {work: '10', leisure: '6', travel: '1', sleep: '8'}), RangeError);
});
