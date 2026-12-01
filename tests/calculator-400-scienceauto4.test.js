'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const definitions = require('../content/calculator_catalog_scienceauto4.json');
require('../static/js/calculator-400-scienceauto4.js');
const engines = globalThis.AgeCalc100;
const localeCodes = ['ko','en','ja','es','pt-BR','zh-CN'];
const definitionsById = Object.fromEntries(definitions.map(item=>[item.id,item]));
const defaults = id => Object.fromEntries(definitionsById[id].fields.map(field=>[field.id,String(field.value)]));
const run = (id, options = {}) => engines[id]({...defaults(id),...options});
const near = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);

test('20 science and automotive pages have six locale versions and finite browser defaults', () => {
    assert.deepEqual(definitions.map(entry=>entry.id), Array.from({length:20},(_, i)=>331+i));
    for (const spec of definitions) {
        assert.deepEqual(Object.keys(spec.title), localeCodes);
        for (const locale of localeCodes) {
            assert.ok(spec.note[locale].length >= 30);
            assert.ok(spec.fields.every(field=>field.label[locale]));
            assert.ok(spec.results.every(field=>field.label[locale]));
            const output = engines[spec.id](defaults(spec.id), locale);
            let shown = 0;
            for (const outputField of spec.results) {
                const value = output[outputField.id];
                if (value == null) continue;
                shown += 1;
                assert.ok(typeof value === 'string' || Number.isFinite(value), spec.slug);
            }
            assert.ok(shown > 0, spec.slug);
        }
    }
});

test('solution and gas models preserve units, choose the right variable and reject inconsistent inputs', () => {
    assert.deepEqual(run(331), {moles:0.1,molarity:0.2});
    assert.deepEqual(run(332), {factor:5,stock:50,added:200});
    assert.throws(()=>run(332,{target:'2'}), RangeError);
    near(run(334,{direction:'mole',amount:'36.03'}).moles,2);
    near(run(335,{pressure:''}).pressure,101.38819036377488);
    near(run(335,{solve:'v',pressure:'101.325',volume:''}).volume,22.41396954501414);
    assert.throws(()=>run(335,{amount:''}),RangeError);
    near(run(336,{ion:'oh',concentration:'0.0001'}).ph,10);
    near(run(339,{factor:'1',concentration:'.1',temperature:'298.15'}).pressure,247.89570296024);
    assert.deepEqual(run(338),{halfLives:3,remaining:12.5,percent:12.5});
    near(run(340,{initial:'70',final:'20'}).kilojoules,-20.92);
});

test('formula parsing and exact balance support groups and preserve positive primitive coefficients', () => {
    near(run(333,{formula:'Ca(OH)₂'}).mass,74.092);
    near(run(333,{formula:'CuSO4·5H2O'}).mass,249.677);
    near(run(333,{formula:'K4[Fe(CN)6]'}).mass,368.345);
    for (const formula of ['[NaCl)', 'Na0Cl','c', 'Ca()2', 'H2O+']) {
        assert.throws(()=>run(333,{formula}),RangeError);
    }
    assert.deepEqual(run(337),{equation:'4 Fe + 3 O2 → 2 Fe2O3',coefficients:'4 : 3 : 2'});
    assert.equal(run(337,{equation:'Na2CO3 + CaCl2 → CaCO3 + NaCl'}).coefficients,'1 : 1 : 1 : 2');
    assert.equal(run(337,{equation:'Al2(SO4)3 + Ca(OH)2 → Al(OH)3 + CaSO4'}).coefficients,'1 : 3 : 2 : 3');
    for (const equation of ['Fe → Fe2O3','C + O2 → CO + CO2','H2O + → H2 + O2']) {
        assert.throws(()=>run(337,{equation}),RangeError);
    }
});

test('tire and wheel formulas keep signs and nominal diameters distinct', () => {
    near(run(341).before,631.9);
    near(run(341).after,634.3);
    near(run(341).trueSpeed,100.3798069314765);
    near(run(341,{after:'LT235/85R16'}).after,805.9);
    assert.throws(()=>run(341,{after:'225/05R00'}),RangeError);
    const spacer = run(342,{spacer:'10'});
    near(spacer.offset,30);
    near(spacer.outward,27.7);
    near(spacer.inward,-2.3);
    near(run(343,{rpm:String(run(343).rpm)}).speed,100);
    near(run(344).overall,6.15);
});

test('published engine dimensions and unit power conversions reproduce expected nominal values', () => {
    near(run(345).total,890.2089199843069);
    assert.deepEqual(run(346),{ratio:10,total:500});
    near(run(347,{unit:'ps',power:'100',mass:'1000'}).kwPerTonne,73.549875);
    near(run(347,{unit:'hp',power:'100',mass:'1000'}).kwPerTonne,74.5699871582);
    assert.equal(run(347,{power:'0'}).kilogramsPerKw,null);
});

test('ownership scenarios and stopping estimates use annual and flat-road assumptions', () => {
    assert.deepEqual(run(348),{running:2125000,depreciation:3200000,annual:7725000,total:38625000,perKm:515});
    assert.equal(run(348,{distance:'0'}).perKm,null);
    const comparison = run(349);
    near(comparison.savings,1385000);
    near(comparison.years,5000000/1385000);
    assert.equal(run(349,{premium:'0'}).years,null);
    assert.equal(run(349,{electricity:'1000'}).years,null);
    assert.deepEqual(run(350,{speed:'36',reaction:'2',deceleration:'5'}),{reaction:20,braking:10,total:30});
});
