const assert = require('node:assert/strict');
const {test} = require('node:test');
const directory = '..';
const catalog = require(directory + '/content/calculator_catalog_work.json');
require(directory + '/static/js/calculator-100-work.js');
const calculators = globalThis.AgeCalc100;
function calculate(id, updates = {}) {
    const tool = catalog.find(item => item.id === id);
    const values = Object.fromEntries(tool.fields.map(field => [field.id, String(field.value === 'today' ? '2026-12-01' : field.value)]));
    return calculators[id]({...values, ...updates});
}
test('all labor calculator defaults are finite with matching keys', () => {
    assert.deepEqual(catalog.map(tool => tool.id), Array.from({length: 15}, (_, index) => index + 1));
    for (const tool of catalog) {
        const result = calculate(tool.id);
        assert.deepEqual(Object.keys(result).sort(), tool.results.map(item => item.id).sort());
        for (const value of Object.values(result)) {
            assert.ok(typeof value === 'string' || Number.isFinite(value), JSON.stringify(result));
        }
    }
});
test('statutory thresholds and ordinary wage floor', () => {
    assert.equal(calculate(1, {start: '2025-01-01', end: '2026-01-01', dailyOrdinary: '110000'}).retirement, 3300000);
    assert.equal(calculate(1, {start: '2025-01-01', end: '2025-12-31'}).retirement, 0);
    assert.equal(calculate(1, {start: '2025-01-01', end: '2026-01-01', weeklyHours: '14.9'}).retirement, 0);
    assert.equal(calculate(2, {weekly: '20', hourly: '12000'}).allowance, 48000);
    assert.equal(calculate(2, {weekly: '14.99', hourly: '12000'}).allowance, 0);
    assert.equal(calculate(2, {weekly: '15', hourly: '12000'}).allowance, 36000);
    assert.equal(calculate(2, {qualified: 'no'}).allowance, 0);
    assert.equal(calculate(3, {year: '2026', daily: '50000', workHours: '8'}).dailyBenefit, 66048);
    assert.equal(calculate(3, {year: '2026', daily: '200000', workHours: '8'}).dailyBenefit, 68100);
    assert.equal(calculate(3, {ageGroup: 'protected', insured: '10'}).days, 270);
    assert.equal(calculate(4, {start: '2025-01-01', reference: '2025-12-31', nonAttendance: '0'}).granted, 11);
    assert.equal(calculate(4, {start: '2025-01-01', reference: '2026-01-01', attendance: '80'}).granted, 15);
    assert.equal(calculate(4, {start: '2025-01-01', reference: '2028-01-01', attendance: '80'}).granted, 16);
    assert.equal(calculate(4, {start: '2025-01-01', reference: '2028-01-01', attendance: '79', nonAttendance: '3'}).granted, 9);
    assert.equal(calculate(5, {dailyWage: '96000', unused: '5'}).allowance, 480000);
});
test('night, holiday, overtime parts do not double-count pay', () => {
    assert.equal(calculate(6, {start: '21:00', end: '06:00', breakMinutes: '60', hourly: '12000'}).nightPay, 42000);
    assert.equal(calculate(6, {start: '05:00', end: '23:00', breakMinutes: '0', hourly: '12000'}).nightHours, 2);
    assert.throws(() => calculate(6, {start: '10:00', end: '12:00', breakMinutes: '15'}), RangeError);
    assert.equal(calculate(7, {hours: '10', night: '1', hourly: '12000'}).total, 198000);
    assert.equal(calculate(8, {hours: '3', night: '1', hourly: '12000'}).total, 60000);
});
test('withholding estimate reverse, average, and tenure reuse', () => {
    assert.equal(calculate(9, {amount: '1000000', direction: 'gross'}).net, 967000);
    assert.deepEqual(calculate(9, {amount: '99999', direction: 'gross'}), {
        gross: 99999, net: 96719, income: 2990, local: 290
    });
    assert.equal(calculate(9, {amount: '27', direction: 'net'}).net, 27);
    assert.equal(calculate(9, {amount: '967000', direction: 'net'}).gross, 1000000);
    assert.equal(calculate(10, {monthly: '2090000', supplements: '0', annual: '0', monthlyHours: '209'}).hourly, 10000);
    assert.equal(calculate(11, {wages: '9000000', days: '90', annualBonus: '0', annualLeave: '0', dailyOrdinary: '120000'}).basis, 120000);
    assert.equal(calculate(12, {start: '2024-02-29', reference: '2025-02-28'}).nextDate, '2025-03-01');
    assert.equal(calculate(12, {start: '2024-02-29', reference: '2025-02-28'}).elapsed, 365);
});
test('minimum wage and family leave examples', () => {
    assert.equal(calculate(13, {year: '2027', weekly: '40', entitled: 'yes', deductions: '0'}).gross, 2236300);
    assert.equal(calculate(13, {year: '2026', weekly: '40', entitled: 'yes', deductions: '0'}).gross, 2156880);
    assert.equal(calculate(14, {mode: 'standard', months: '12', ordinary: '4000000'}).total, 23100000);
    assert.equal(calculate(14, {mode: 'parent', months: '6', partnerMonths: '6', ordinary: '4500000'}).total, 20000000);
    assert.throws(() => calculate(14, {mode: 'parent', partnerMonths: '0'}), RangeError);
    assert.equal(calculate(14, {mode: 'single', months: '3', ordinary: '4000000'}).total, 9000000);
    assert.equal(calculate(15, {type: 'single', company: 'priority', insured: 'yes', ordinary: '3000000'}).total, 8200000);
    assert.equal(calculate(15, {type: 'single', company: 'large', insured: 'yes', ordinary: '3000000'}).employer, 6000000);
    assert.equal(calculate(15, {type: 'preterm', company: 'priority', insured: 'yes', ordinary: '3000000'}).insurance, 7333330);
    assert.equal(calculate(15, {type: 'multiple', company: 'large', insured: 'no', ordinary: '3000000'}).days, 120);
});
