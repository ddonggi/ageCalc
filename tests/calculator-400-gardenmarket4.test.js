'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const catalog = require('../content/calculator_catalog_gardenmarket4.json');
require('../static/js/calculator-400-gardenmarket4.js');
const calculators = globalThis.AgeCalc100;

function values(spec, locale = 'ko') {
    return Object.fromEntries(spec.fields.map(field => [field.id, String(
        typeof field.value === 'object' ? field.value[locale] : field.value
    )]));
}

function run(id, changes = {}) {
    const spec = catalog.find(item => item.id === id);
    return calculators[id]({...values(spec), ...changes});
}

test('30 tools load every default in six locales and declare outputs', () => {
    const locales = ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN'];
    assert.deepEqual(catalog.map(item => item.id), Array.from({length:30}, (_, i) => 351 + i));
    for (const item of catalog) {
        for (const locale of locales) {
            assert.ok(item.title[locale] && item.note[locale], item.slug);
            for (const field of item.fields) assert.ok(field.label[locale], field.id);
            for (const result of item.results) assert.ok(result.label[locale], result.id);
            const result = calculators[item.id](values(item, locale), locale);
            assert.deepEqual(Object.keys(result).sort(), item.results.map(row => row.id).sort(), item.id);
            for (const output of Object.values(result)) {
                assert.ok(typeof output === 'string' || Number.isFinite(output), item.slug);
            }
        }
    }
});

test('soil, mulch and seed calculations round up packs but retain underlying volume', () => {
    assert.equal(run(351, {upper:'20', lower:'20', fillHeight:'10'}).volume, Math.PI);
    assert.equal(run(352, {length:'2', width:'1', depth:'25', count:'2', extra:'0', bagVolume:'25'}).bags, 40);
    assert.equal(run(353, {depth:'2', existing:'3'}).liters, 0);
    assert.equal(run(354, {width:'2.4', rowGap:'60', length:'4', plantGap:'40'}).total, 40);
    assert.equal(run(355, {area:'100', rate:'40', extra:'0', bagWeight:'2'}).bags, 2);
    assert.equal(run(355, {area:'100', rate:'40', extra:'1', bagWeight:'2'}).bags, 3);
});

test('NPK labels preserve oxide equivalents and irrigation separates net and gross', () => {
    assert.deepEqual(run(356, {mass:'20', nitrogen:'10', phosphate:'5', potash:'8'}), {
        nitrogen:2, phosphate:1, potash:1.6,
    });
    assert.throws(() => run(356, {nitrogen:'80', phosphate:'30'}), RangeError);
    assert.deepEqual(run(357), {net:1200, gross:1500, runtime:60});
    assert.equal(run(357, {rain:'9'}).gross, 0);
    assert.deepEqual(run(358), {gross:360,saleable:306,loss:54});
    assert.deepEqual(run(360), {floor:60,crossSection:16.5,volume:165});
    assert.throws(() => run(360, {ridgeHeight:'1'}), RangeError);
});

test('watering and aquarium use physical volume and input-only assumptions', () => {
    assert.equal(run(361).net, 52.6);
    assert.throws(() => run(361, {displacement:'100'}), RangeError);
    assert.equal(run(362, {change:'100'}).remaining, 0);
    assert.deepEqual(run(363), {measured:450,turns:4.5,desired:500});
    assert.deepEqual(run(364), {grams:1528,kilograms:1.528});
    assert.deepEqual(run(365), {liters:9,kilograms:11.700000000000001,bags:3});
});

test('harvest, food depletion and gestation preserve civil dates and time anchors', () => {
    assert.deepEqual(run(359,{sown:'2024-02-28',minDays:'1',maxDays:'2'}), {
        earliest:'2024-02-29', latest:'2024-03-01',
    });
    assert.throws(() => run(359,{sown:'2023-02-29'}), RangeError);
    assert.throws(() => run(359,{minDays:'5',maxDays:'4'}), RangeError);
    assert.equal(run(368,{start:'2024-02-28',stock:'.8',grams:'400',count:'1'}).date,'2024-03-01');
    assert.equal(run(368,{start:'2024-02-28',stock:'0'}).date,'2024-02-28');
    assert.equal(run(369,{days:'21',interval:'21'}).fills, 1);
    assert.equal(run(369,{days:'22',interval:'21'}).fills, 2);
    assert.equal(run(366).dailyCost, 1487.5);
    assert.equal(run(367).total, 18300000);
    assert.deepEqual(run(370,{reference:'2024-02-29',basis:'dog_mating'}), {
        start:'2024-04-27',end:'2024-05-11',minimum:58,maximum:72,
    });
    assert.deepEqual(run(370,{reference:'2024-02-29',basis:'dog_ovulation'}), {
        start:'2024-04-28',end:'2024-05-06',minimum:59,maximum:67,
    });
    assert.equal(run(370, {basis:'cat_mating'}).minimum,63);
});

test('marketing ratios use distinct denominators and avoid undefined results', () => {
    assert.deepEqual(run(371), {multiple:4.5,percent:450});
    assert.equal(run(372).roi, 87.5);
    assert.equal(run(373).cpc, 62.5);
    assert.equal(run(374).cpm, 2500);
    assert.equal(run(375).ctr, 3);
    assert.equal(run(376,{conversions:'12.5'}).cpa, 4000);
    assert.equal(run(377,{marketing:'50',sales:'80',newCustomers:'10'}).cac, 13);
    assert.deepEqual(run(378), {revenue:600000, contribution:240000, net:205000});
    assert.equal(run(379,{visits:'50',converted:'50'}).rate,100);
    assert.throws(() => run(379,{visits:'50',converted:'51'}),RangeError);
    assert.deepEqual(run(380,{target:'1000',order:'333.33',rate:'2.5'}),{orders:4,visits:160});
    assert.throws(() => run(371,{spend:'0'}),RangeError);
    assert.throws(() => run(373,{clicks:'0'}),RangeError);
});
