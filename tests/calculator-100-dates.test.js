'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
require('../static/js/calculator-100-dates.js');
const calendar = require('../static/js/global-calculations.js');
const catalog = require('../content/calculator_catalog_dates.json');
const run = (id, values) => globalThis.AgeCalc100[id](values);

for (const entry of catalog) {
    test(`${entry.id} has a result for each localized result field`, () => {
        const values = Object.fromEntries(entry.fields.map(field => [field.id, field.value === 'today' ? calendar.today() : String(field.value ?? '')]));
        const result = run(entry.id, values);
        assert.deepEqual(Object.keys(result).sort(), entry.results.map(field => field.id).sort());
        assert.ok(Object.values(result).every(value => Number.isFinite(value) || (typeof value === 'string' && value.length)));
        for (const locale of ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN']) {
            if (entry.id === 59 && locale !== 'ko') continue;
            for (const copy of [entry.title, entry.description, entry.note, ...entry.fields.map(field => field.label), ...entry.results.map(row => row.label)]) {
                assert.ok(copy[locale], `${entry.id} ${locale} translation`);
            }
        }
    });
}

test('business days exclude weekend, unique holidays, and optional endpoint', () => {
    assert.deepEqual(run(56, {start: '2027-01-01', end: '2027-01-04', inclusion: 'both', holidays: '2027-01-01, 2027-01-02, 2027-01-01'}), {business: 1, weekends: 2, holidays: 1});
    assert.deepEqual(run(56, {start: '2027-01-01', end: '2027-01-04', inclusion: 'start', holidays: '2027-01-01'}), {business: 0, weekends: 2, holidays: 1});
    assert.throws(() => run(56, {start: '2027-01-01', end: '2027-01-04', inclusion: 'both', holidays: '2027-02-29'}));
});

test('workdays respect leap February, Saturday shift, and holiday overlap', () => {
    assert.deepEqual(run(57, {year: '2028', month: '2', schedule: 'six', holidays: '2028-02-29, 2028-02-27'}), {workdays: 24, daysOff: 5, holidays: 1});
});

test('remaining weekdays count from tomorrow and handle the same day', () => {
    assert.deepEqual(run(58, {reference: '2027-01-01', end: '2027-01-04'}), {weekdays: 1, weekends: 2});
    assert.deepEqual(run(58, {reference: '2027-01-01', end: '2027-01-01'}), {weekdays: 0, weekends: 0});
});

test('Korean military month arithmetic uses target month end for missing anniversary day', () => {
    assert.equal(run(59, {start: '2026-08-31', branch: 'army', adjustment: '0', reference: '2028-01-01'}).discharge, '2028-02-29');
    assert.equal(run(59, {start: '2026-08-15', branch: 'army', adjustment: '2', reference: '2028-01-01'}).discharge, '2028-02-16');
});

test('gestational age, due date, cycle dates and ISO week cross month and year', () => {
    assert.deepEqual(run(60, {start: '2026-01-01', reference: '2026-02-15'}), {weeks: 6, days: 3, due: '2026-10-08'});
    assert.equal(run(61, {start: '2026-01-01', cycle: '30'}).due, '2026-10-10');
    assert.deepEqual(run(62, {start: '2026-01-01', cycle: '28'}), {ovulation: '2026-01-14', fertileStart: '2026-01-09', fertileEnd: '2026-01-14'});
    assert.equal(run(63, {start: '2026-12-11', cycle: '28', length: '5'}).second, '2027-02-05');
    assert.equal(run(64, {year: '1900'}).days, 365);
    assert.equal(run(64, {year: '2000'}).days, 366);
    assert.deepEqual(run(65, {date: '2027-01-01'}), {iso: '2026-W53', monday: '2026-12-28', sunday: '2027-01-03'});
});

test('health and fitness formula examples and rejected inconsistencies', () => {
    assert.equal(run(66, {sex: 'male', age: '30', height: '175', weight: '70'}).energy, 1648.75);
    assert.equal(run(67, {sex: 'female', age: '30', height: '160', weight: '60', activity: 'low'}).energy, 2149.87);
    assert.deepEqual(run(68, {energy: '2000', carbs: '50', protein: '20', fat: '30'}), {carbs: 250, protein: 100, fat: 200 / 3});
    assert.throws(() => run(68, {energy: '2000', carbs: '50', protein: '20', fat: '40'}));
    assert.deepEqual(run(69, {weight: '70'}), {rda: 56, athleteLow: 98, athleteHigh: 140});
    assert.equal(run(70, {weight: '75', goal: '70', weekly: '0.5', start: '2026-01-01'}).date, '2026-03-12');
    assert.deepEqual(run(71, {age: '30'}), {max: 190, moderate: '95–133', vigorous: '133–162'});
    assert.equal(run(72, {sex: 'male', consumed: '1.5'}).remainder, 1.5);
    assert.equal(run(73, {mode: 'pace', pace: '5:00', speed: '22'}).kph, 12);
    assert.equal(run(73, {mode: 'speed', pace: '10:00', speed: '12'}).kmPace, '5:00');
    assert.equal(run(74, {weight: '100', repetitions: '10'}).maximum, 100 * 36 / 27);
    assert.equal(run(74, {weight: '100', repetitions: '1'}).maximum, 100);
    assert.equal(run(75, {weight: '70', minutes: '60', activity: 'walk'}).total, 266);
});
