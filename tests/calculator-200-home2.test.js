'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const catalog = require('../content/calculator_catalog_home2.json');
const calculators = require('../static/js/calculator-200-home2.js');

function calculate(id, input = {}, locale = 'ko') {
    const spec = catalog.find(item => item.id === id);
    const fields = Object.fromEntries(spec.fields.map(field => [field.id, String(field.value)]));
    return calculators[id]({ ...fields, ...input }, locale);
}

function close(actual, expected) {
    assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} differs from ${expected}`);
}

test('each housing, education and delivery page exposes genuine numeric results from its example', () => {
    assert.deepEqual(catalog.map(item => item.id), [...Array.from({length: 20}, (_, i) => 131 + i), 191, 193]);
    for (const spec of catalog) {
        for (const locale of Object.keys(spec.title)) {
            const answer = calculate(spec.id, {}, locale);
            assert.deepEqual(Object.keys(answer).sort(), spec.results.map(result => result.id).sort(), spec.slug);
            assert.ok(Object.values(answer).some(Number.isFinite), spec.slug);
            assert.ok(Object.values(answer).every(value => value === null || Number.isFinite(value)), spec.slug);
        }
    }
});

test('lease interest, refinance costs, rent credit limits and housing balance', () => {
    assert.deepEqual(calculate(131, { otherFees: '400000' }), {
        monthly: 300000, termInterest: 7200000, borrowingCost: 7600000, maturityPrincipal: 100000000,
    });
    const oneYear = { insured: '100000000', deposit: '100000000', propertyValue: '200000000', days: '365' };
    assert.equal(calculate(132, { ...oneYear, priorityDebt: '40000000' }).fee, 97000);
    assert.equal(calculate(132, { ...oneYear, priorityDebt: '40000000', seniorEvidence: 'missing' }).rate, .097);
    assert.equal(calculate(132, { ...oneYear, priorityDebt: '40000000', propertyType: 'other', seniorEvidence: 'missing' }).rate, .172);
    assert.equal(calculate(132, { ...oneYear, priorityDebt: '40000001' }).rate, .117);
    assert.equal(calculate(132, { ...oneYear, priorityDebt: '101000000' }).surcharge, 13700);
    assert.throws(() => calculate(132, { ...oneYear, insured: '100000001' }), RangeError);

    const highRent = { wages: '55000000', totalIncome: '45000000', rentPaid: '15000000' };
    assert.deepEqual(calculate(133, highRent), { rate: 17, cap: 10000000, taxCredit: 1700000 });
    assert.equal(calculate(133, { ...highRent, totalIncome: '45000001' }).rate, 15);
    assert.equal(calculate(133, { ...highRent, wages: '80000001' }).rate, 0);
    assert.equal(calculate(133, { ...highRent, eligible: 'no' }).taxCredit, 0);
    assert.equal(calculate(134).difference, 5400000);
    assert.throws(() => calculate(134, { depositB: '5000', loanB: '6000' }), RangeError);
    assert.equal(calculate(136, { adjustments: '4000', returned: '20000' }).remaining, 512000);
    assert.equal(calculate(140, { newMortgage: '25000000' }).annualRemaining, -8000000);
});

test('room dimensions and zoning limits use square metres with signed remaining allowance', () => {
    close(calculate(137).pyeong, 3.4848);
    assert.equal(calculate(137, { apartmentArea: '0' }).share, null);
    assert.equal(calculate(138, { measuredArea: '200' }).remaining, -20);
    assert.equal(calculate(139).ratio, 160);
});

test('school rank half-up limits, tied midranks, GPA and score scales', () => {
    assert.equal(calculate(141, { group: '178', rank: '18', ties: '1' }).grade, 1);
    assert.equal(calculate(141, { group: '96', rank: '1', ties: '19' }).grade, 2);
    assert.equal(calculate(141, { group: '100', rank: '89', ties: '4', system: 'nine' }).grade, 8);
    close(calculate(142, { gpaValues: '4,5; 4,0', creditValues: '2; 2' }, 'es').gpa, 4.25);
    assert.throws(() => calculate(142, { gpaValues: '4 3', creditValues: '3' }), RangeError);
    assert.equal(calculate(143, {gpa: '4', scale: '4', destination: '4.3'}).otherScale, 4.3);
    assert.equal(calculate(144, { subject: 'history', score: '39' }).grade, 2);
    assert.equal(calculate(144, { subject: 'language', score: '45' }).grade, 1);
    assert.equal(calculate(144, { subject: 'manual', score: '124', cuts: '130 124 117 110 101 94 87 80' }).grade, 2);
    assert.throws(() => calculate(144, { subject: 'manual', score: '124', cuts: '130 124 129 110 101 94 87 80' }), RangeError);
});

test('exam, TOEIC, reading, calendar and typing results respect their input bounds', () => {
    assert.equal(calculate(145, { questions: '34', wrong: '3', blank: '4' }).correct, 27);
    assert.throws(() => calculate(145, { questions: '5', wrong: '3', blank: '3' }), RangeError);
    assert.equal(calculate(146, { questions: '33', target: '60' }).required, 20);
    assert.equal(calculate(147, { target: '750', plannedListening: '450' }).requiredReading, 300);
    assert.throws(() => calculate(147, { target: '990', plannedListening: '450' }), RangeError);
    assert.equal(calculate(148, { start: '2028-02-28', exam: '2028-03-01' }).days, 2);
    assert.throws(() => calculate(148, { start: '2027-02-29' }), RangeError);
    assert.equal(calculate(149, { amount: '60', done: '60' }).readingDays, 0);
    close(calculate(150, {characters: '250', mistakes: '8', seconds: '60'}).accurateWpm, 48.4);
});

test('official parcel brackets and 2026 domestic postage boundaries', () => {
    assert.deepEqual(calculate(191), { size: 80, counter: 4000, pickup: 5000, hanjin: 4300, minimum: 4000 });
    assert.equal(calculate(191, {mass: '20.1'}).hanjin, null);
    assert.equal(calculate(191, {length: '60', width: '40', height: '21', mass: '3'}).counter, 13000);
    assert.deepEqual(calculate(191, {length: '110', width: '12', height: '10'}), {
        size: 132, counter: null, pickup: null, hanjin: 6500, minimum: 6500,
    });
    assert.equal(calculate(193).total, 2900);
    assert.equal(calculate(193, { service: 'ordinary', grams: '50.01' }).total, 710);
    assert.equal(calculate(193, { service: 'registered', grams: '1000' }).total, 5270);
    assert.equal(calculate(193, { service: 'registered', grams: '1000.01' }).total, 5390);
    assert.equal(calculate(193, { service: 'express', grams: '6000.01' }).total, 8870);
    assert.throws(() => calculate(193, { service: 'registered', grams: '6000.01' }), RangeError);
});
