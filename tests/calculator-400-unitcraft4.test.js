'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
require('../static/js/calculator-400-unitcraft4.js');
const items = require('../content/calculator_catalog_unitcraft4.json');
const calc = (id, changes={}, locale='en') => {
    const tool=items.find(item=>item.id===id);
    return globalThis.AgeCalc100[id]({...Object.fromEntries(tool.fields.map(f=>[f.id,String(f.value)])),...changes},locale);
};
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, a + ' != ' + b);

test('all 30 default tools have six localized field labels and usable output', () => {
    assert.equal(items.length,30);
    for(const item of items) for(const locale of Object.keys(item.title)) {
        for(const field of item.fields) assert.ok(field.label[locale]);
        const result=calc(item.id,{},locale);
        const values=item.results.map(f=>result[f.id]).filter(v=>v!=null);
        assert.ok(values.length && values.every(v=>typeof v==='string' || Number.isFinite(v)), item.slug);
    }
});
test('conversion factors preserve gallon systems, signed angles and troy ounces',()=>{
    near(calc(301,{value:'1',from:'atm',to:'Pa'}).answer,101325);
    near(calc(302,{value:'1',from:'kWh',to:'kJ'}).answer,3600);
    near(calc(303,{value:'-180'}).answer,-Math.PI);
    near(calc(306,{value:'10',from:'L/100 km',to:'km/L'}).answer,10);
    assert.notEqual(calc(306,{value:'30',from:'mpg (US)'}).answer,calc(306,{value:'30',from:'mpg (Imp)'}).answer);
    near(calc(308).answer,3.75);
    near(calc(308,{from:'oz t'}).answer,31.1034768);
    near(calc(309).answer,.1);
});
test('textile rounding and printing use physical layout and cost constraints',()=>{
    assert.equal(calc(382).stitches,106);
    assert.equal(calc(383).rows,3);
    assert.throws(()=>calc(383,{fabric:'41'}),RangeError);
    assert.equal(calc(384).panels,4);
    assert.equal(calc(384).length,270);
    assert.equal(calc(385).material,2880);
    const len=calc(386,{mode:'length',amount:'350'}).answer;
    near(calc(386,{mode:'weight',amount:String(len)}).answer,350);
    assert.equal(calc(389).answer,10);
});
test('candle ratios use wax rather than mixture as the denominator',()=>{
    const candle=calc(387);
    near(candle.wax+candle.fragrance,candle.total);
    near(candle.fragrance / candle.wax,.06);
    assert.equal(calc(388).fragrance,40);
    near(calc(388).mixShare,100*40/540);
});
test('music timing and equal temperament handle edges and alternate references',()=>{
    assert.equal(calc(391).answer,500);
    assert.equal(calc(392).clock,'00:10:24');
    assert.throws(()=>calc(392,{tracks:'10:60'}),RangeError);
    near(calc(393,{bpm:'120',note:'4',style:'1.5'}).milliseconds,750);
    assert.equal(calc(394).frequency,440);
    assert.equal(calc(394,{note:'C♭4'}).midi,59);
    near(calc(394,{mode:'frequency',reference:'442',frequency:'442'}).cents,0);
    assert.equal(calc(398,{semitones:'12'}).frequency,880);
});
test('audio estimation distinguishes uncompressed bits, decimal MB, and speaker loads',()=>{
    assert.equal(calc(396).bytes,31752000);
    assert.equal(calc(397).average,320);
    assert.throws(()=>calc(395,{far:'4',near:'8'}),RangeError);
    const force=calc(399,{length:'50',mass:'1',frequency:'100'}).force;
    near(force,10);
    assert.deepEqual(calc(400),{series:20,parallel:2});
    near(calc(400,{values:'4,5; 4,5'},'pt-BR').parallel,2.25);
    assert.throws(()=>calc(400,{values:'0; 8'}),RangeError);
});
