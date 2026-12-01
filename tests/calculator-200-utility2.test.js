'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
require('../static/js/calculator-200-utility2.js');
const catalog = require('../content/calculator_catalog_utility2.json');
const calc = globalThis.AgeCalc100;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('all utility tools return finite or textual results for defaults in six languages', () => {
    for (const spec of catalog) {
        for (const locale of Object.keys(spec.title)) {
            const values = Object.fromEntries(spec.fields.map(field => [
                field.id, String(typeof field.value === 'object' ? field.value[locale] : field.value),
            ]));
            const result = calc[spec.id](values, locale);
            assert.ok(spec.results.some(({id}) => result[id] != null), `${spec.id} ${locale}`);
            assert.ok(Object.values(result).every(value => typeof value === 'string' || Number.isFinite(value)), `${spec.id} ${locale}`);
        }
    }
});

test('statistics handle odd/even data, ties, and extreme binomial probabilities', () => {
    assert.deepEqual(calc[151]({values:'1; 2; 2; 9',score:'2'},'en'), {rank:50,top:50,below:1,tied:2});
    assert.equal(calc[152]({values:'1,5; 3,5'},'pt-BR').median,2.5);
    assert.equal(calc[153]({values:'1; 2; 3'},'en').count,0);
    near(calc[154]({success:'50',trials:'3',successes:'2'}).exact,37.5);
    near(calc[154]({success:'50',trials:'3',successes:'2'}).any,87.5);
    assert.equal(calc[154]({success:'100',trials:'1000',successes:'1000'}).exact,100);
    assert.deepEqual(calc[155]({n:'5',r:'2'},'en'),{permutations:'20',combinations:'10'});
});

test('quadratic supports conjugates, cancellation, and constant equations', () => {
    assert.deepEqual(calc[156]({a:'1',b:'0',c:'1'}),{discriminant:-4,real:-0,imaginary:1});
    const roots = calc[156]({a:'1',b:'100000000',c:'1'});
    near(roots.root * roots.second,1);
    assert.deepEqual(calc[156]({a:'0',b:'0',c:'1'}),{count:0});
});

test('digital conversions accept CSS shorthand, signed timestamps and multibyte UTF-8', () => {
    near(calc[181]({mode:'hex',hex:'#0f08'}).alpha, 100 * 136 / 255);
    assert.equal(calc[181]({mode:'rgb',hex:'0, 255, 255'}).hex, '#00FFFF');
    assert.equal(calc[182]({hue:'-120',saturation:'100',lightness:'50'}).hex,'#0000FF');
    assert.equal(calc[186]({amount:'100',from:'Mbps',to:'MB/s'}).converted,12.5);
    assert.equal(calc[189]({mode:'iso',time:'2024-02-29T20:59:59+09:00'}).date,'2024-02-29T11:59:59.000Z');
    assert.equal(calc[189]({mode:'ms',time:'-1'}).date,'1969-12-31T23:59:59.999Z');
    assert.throws(() => calc[189]({mode:'iso',time:'2023-02-29T00:00:00Z'}),RangeError);
    const input = calc[190]({mode:'encode',input:'한글\n👋'}).output;
    assert.equal(calc[190]({mode:'decode',input}).output,'한글\n👋');
    assert.throws(() => calc[190]({mode:'decode',input:'/w=='}), RangeError);
});

test('shipping uses the greater weight; recipe preserves units and requires density only across dimensions', () => {
    assert.deepEqual(calc[192]({length:'50',width:'35',height:'30',divisor:'5000',actual:'7',increment:'.5'}),{volume:10.5,charge:10.5,rounded:10.5});
    assert.equal(calc[196]({base:'2',target:'4',ingredients:'1 1/2 cups flour\n0.5 tsp salt'},'en').ingredients,'3 cups flour\n1 tsp salt');
    assert.equal(calc[197]({amount:'2',from:'tbsp',to:'mL',cup:'180',density:'0'}).converted,30);
    assert.throws(() => calc[197]({amount:'1',from:'paper cup',to:'g',cup:'180',density:'0'}),RangeError);
    near(calc[197]({amount:'1',from:'paper cup',to:'g',cup:'180',density:'.6'}).converted,108);
    near(calc[200]({capacity:'10000',voltage:'3.7',efficiency:'85',load:'6'}).runtime, 31.45 / 6);
});
