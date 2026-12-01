'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../static/js/calculator-100-everyday.js');
const calculators = globalThis.AgeCalc100;
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' != ' + expected);

test('fractions normalize signs, division by zero is rejected, and one is neither prime nor composite', () => {
    assert.equal(calculators[42]({a: '1', b: '-3', c: '1', d: '6', operator: '+'}).simplified, '-1/6');
    assert.throws(() => calculators[42]({a: '1', b: '3', c: '0', d: '6', operator: '/'}), RangeError);
    assert.equal(calculators[48]({amount:'1'}, 'en').classification, 'Neither prime nor composite');
    assert.equal(calculators[48]({amount:'97'}, 'en').classification, 'Prime');
    assert.deepEqual(calculators[47]({a: '24', b: '36'}), {gcd:12, lcm:72});
});

test('decimal separators, weighted average, and sample and population variances', () => {
    assert.equal(calculators[43]({values: '1,5;2,5'}, 'es').mean, 2);
    assert.equal(calculators[44]({values: '80;95', weights: '40;60'}, 'en').mean, 89);
    assert.throws(() => calculators[44]({values: '80;95', weights: '0;0'}, 'en'), RangeError);
    close(calculators[45]({values:'2;4;4;4;5;5;7;9',sample:'1'}, 'en').variance, 32/7);
    assert.equal(calculators[45]({values:'2;4;4;4;5;5;7;9',sample:'0'}, 'en').variance, 4);
});

test('customary, absolute temperature, decimal and binary conversions', () => {
    close(calculators[49]({amount:'1',from:'in',to:'cm'}).converted, 2.54);
    assert.equal(calculators[51]({amount:'-459.67',from:'°F',to:'K'}).converted, 0);
    assert.throws(() => calculators[51]({amount:'-300',from:'°C',to:'K'}), RangeError);
    assert.equal(calculators[54]({amount:'1',from:'GiB',to:'MiB'}).converted, 1024);
    assert.equal(calculators[54]({amount:'1',from:'GB',to:'MB'}).converted, 1000);
});

test('vehicle costs, discount stacking, reverse discount and split remainders', () => {
    close(calculators[78]({capacity:'60',start:'20',end:'80',efficiency:'90',price:'320',fee:'0'}).cost, 12800);
    assert.equal(calculators[82]({price:'3000',deposit:'1000',rate:'0',months:'10'}).monthly, 200);
    close(calculators[88]({price:'100000',first:'20',second:'10'}).price, 72000);
    assert.equal(calculators[89]({price:'68000',rate:'15'}).original,80000);
    assert.deepEqual(calculators[86]({amount:'10',people:'3',decimals:'2'}),{lower:3.33,higher:3.34,higherCount:1});
    assert.equal(calculators[90]({price:'50',fixed:'7',fixedMin:'51',rate:'10',rateMin:'10',cap:'2'}).ratePrice, 48);
});

test('digital tools distinguish bytes from bits and show a simplified ratio', () => {
    assert.equal(calculators[96]({count:'100000',rpm:'6'}).estimate,600);
    assert.equal(calculators[98]({minutes:'60',video:'8',audio:'0'}).gb,3.6);
    assert.equal(calculators[99]({amount:'10',unit:'GB',speed:'100',efficiency:'100'}).seconds,800);
    assert.deepEqual(calculators[100]({width:'1920',height:'1080',target:'1280'}),
        {ratio:'16:9',decimal:16/9,height:720});
});
