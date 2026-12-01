'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
require('../static/js/calculator-300-worktravel3.js');
const catalog = require('../content/calculator_catalog_worktravel3.json');
const calc = globalThis.AgeCalc100;
const own = (i, values = {}) => {
    const tool = catalog.find(item => item.id === i);
    return calc[i]({...Object.fromEntries(tool.fields.map(field => [field.id, String(field.value)])), ...values});
};

test('all twenty work and travel tools return complete results for their examples', () => {
    assert.equal(catalog.length,20);
    for (const tool of catalog) {
        const result = own(tool.id);
        const present = tool.results.map(out=>result[out.id]).filter(out=>out != null);
        assert.ok(present.length && present.every(val => typeof val === 'string' || Number.isFinite(val)),tool.slug);
    }
});

test('project dates account for weekends, leap days, and start day convention', () => {
    assert.deepEqual(own(284), {date:'2026-12-09',days:4,elapsed:6});
    assert.deepEqual(own(284,{start:'2024-02-29',hours:'12',daily:'6',schedule:'all'}),{date:'2024-03-01',days:2,elapsed:2});
    assert.deepEqual(own(293,{start:'2024-02-28',end:'2024-03-01'}),{nights:2,days:3});
    assert.throws(()=>own(293,{start:'2026-02-30'}),RangeError);
    assert.throws(()=>own(293,{start:'2026-10-02',end:'2026-10-01'}),RangeError);
    assert.throws(()=>own(286,{minutes:'60',idle:'60'}),RangeError);
});

test('time zones respect vanished and repeated local hours and fractional UTC offsets', () => {
    assert.deepEqual(own(291), {target:'2026-11-30 19:00', utc:'2026-12-01 00:00',difference:-14});
    const repeated = {from:'America/New_York',to:'UTC',day:'2026-11-01',time:'01:30'};
    assert.equal(own(291,repeated).target,'2026-11-01 05:30');
    assert.equal(own(291,{...repeated,overlap:'later'}).target,'2026-11-01 06:30');
    assert.throws(()=>own(291,{...repeated,day:'2026-03-08',time:'02:30'}),RangeError);
    assert.equal(own(292,{from:'Asia/Kolkata',to:'Asia/Seoul'}).difference,3.5);
    assert.equal(own(292,{day:'2026-07-01'}).difference,-13);
    assert.equal(own(292,{fromCustom:'Asia/Bangkok',toCustom:'Pacific/Honolulu'}).difference,-17);
    assert.throws(()=>own(291,{fromCustom:'Invalid/Zone'}),RangeError);
});

test('travel and work costs respect shortages, reservation and one-time costs', () => {
    assert.equal(own(289,{setup:'1200',recurring:'100',frequency:'1',before:'120',after:'0',rate:'100'}).roi,0);
    assert.deepEqual(own(295,{weight:'50',bags:'2',limit:'23'}),{each:25,capacity:46,surplus:4,minimum:3});
    assert.throws(()=>own(297,{food:'80',transport:'30'}),RangeError);
    assert.ok(Math.abs(own(296,{distance:'1000',legs:'2',people:'3',factor:'.0637'}).total - 382.2) < 1e-8);
    assert.equal(own(298,{days:'7',video:'0',audio:'0',other:'1',buffer:'20'}).reserve,8.4);
    assert.equal(own(300,{budget:'100',fixed:'110',days:'2',people:'1'}).personDaily,-5);
});
