'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {bmiResult, aboResult} = require('../static/js/photo-wellness.js');

test('BMI uses metric height and the selected adult reference cutoffs', () => {
    assert.equal(bmiResult(175, 70, 'international').bmi.toFixed(2), '22.86');
    for (const [reference, weights] of [
        ['international', [[18.49, 0], [18.5, 1], [24.99, 1], [25, 2], [29.99, 2], [30, 3]]],
        ['korea', [[18.49, 0], [18.5, 1], [22.99, 1], [23, 2], [24.99, 2], [25, 3], [30, 4], [35, 5]]],
    ]) {
        for (const [weight, category] of weights) {
            assert.equal(bmiResult(200, weight * 4, reference).category, category);
        }
    }
    assert.equal(bmiResult(0, 70, 'korea'), null);
    assert.equal(bmiResult(175, NaN, 'korea'), null);
    assert.equal(bmiResult(175, -70, 'korea'), null);
    assert.equal(bmiResult(175, 70, 'korea', 19, 'female'), null);
});

test('Deurenberg estimate uses the raw BMI and is limited to the reference range', () => {
    assert.equal(bmiResult(175, 70, 'korea').fat, null);
    assert.equal(bmiResult(175, 70, 'korea', 30).fat, null);
    assert.equal(bmiResult(175, 70, 'korea', 30, 'male').fat.toFixed(1), '18.1');
    assert.equal(bmiResult(175, 70, 'korea', 30, 'female').fat.toFixed(1), '28.9');
    assert.equal(bmiResult(200, 41 * 4, 'korea', 30, 'female').fat, null);
    assert.equal(bmiResult(200, 13.8 * 4, 'korea', 30, 'female').fat, null);
    assert.equal(bmiResult(200, 25 * 4, 'korea', 84, 'female').fat, null);
});

test('phenotypes alone show the union of possible types with no assumed frequencies', () => {
    assert.deepEqual(aboResult('A', 'B'), {possible: ['A', 'B', 'AB', 'O'], probabilities: null});
    assert.deepEqual(aboResult('A', 'O'), {possible: ['A', 'O'], probabilities: null});
    assert.deepEqual(aboResult('A', 'B', 'AA'), {possible: ['A', 'AB'], probabilities: null});
    assert.equal(aboResult('A', 'B', 'OO'), null);
    assert.equal(aboResult('A', ''), null);
    assert.equal(aboResult('constructor', 'O'), null);
});

test('resolved genotype probabilities count outcomes from both parents', () => {
    assert.deepEqual(aboResult('A', 'B', 'AO', 'BO'), {
        possible: ['A', 'B', 'AB', 'O'],
        probabilities: {A: 25, B: 25, AB: 25, O: 25},
    });
    assert.deepEqual(aboResult('A', 'A', 'AO', 'AO'), {
        possible: ['A', 'O'],
        probabilities: {A: 75, B: 0, AB: 0, O: 25},
    });
    assert.deepEqual(aboResult('AB', 'O'), {
        possible: ['A', 'B'],
        probabilities: {A: 50, B: 50, AB: 0, O: 0},
    });
    assert.deepEqual(aboResult('O', 'O'), {
        possible: ['O'],
        probabilities: {A: 0, B: 0, AB: 0, O: 100},
    });
    assert.deepEqual(aboResult('A', 'B', 'AA', 'BB'), aboResult('B', 'A', 'BB', 'AA'));
});
