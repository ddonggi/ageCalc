const assert = require('node:assert/strict');
const {test} = require('node:test');
const directory = '..';
const catalog = require(directory + '/content/calculator_catalog_work.json');
require(directory + '/static/js/calculator-100-work.js');
const calculators = globalThis.AgeCalc100;
const december = {paymentDate: '2026-12-31', incomeType: 'general'};
const january = {paymentDate: '2027-01-01', incomeType: 'general'};
const medical = {...january, incomeType: 'medical'};

function calculate(id, updates = {}) {
    const tool = catalog.find(item => item.id === id);
    const values = Object.fromEntries(tool.fields.map(field => [field.id, String(field.value === 'today' ? '2026-12-01' : field.value)]));
    return calculators[id]({...values, ...updates});
}
test('all labor calculators produce finite results with matching keys for valid inputs', () => {
    assert.deepEqual(catalog.map(tool => tool.id), Array.from({length: 15}, (_, index) => index + 1));
    for (const tool of catalog) {
        // Use a reverse case with multiple matches to exercise the optional result row.
        const result = calculate(tool.id, tool.id === 9 ? {...january, direction: 'net', amount: '978000'} : {});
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

test('business income uses the same payment-date rate in both directions', () => {
    const oldRate = {gross: 1000000, income: 30000, local: 3000, withholding: 33000, net: 967000, rates: '3% + 0.3% = 3.3%'};
    const newRate = {gross: 1000000, income: 20000, local: 2000, withholding: 22000, net: 978000, rates: '2% + 0.2% = 2.2%'};
    for (const [inputs, expected] of [
        [december, oldRate],
        [january, newRate],
        [medical, oldRate],
        [{...january, incomeType: 'exception'}, oldRate],
        [{...december, incomeType: 'exception'}, oldRate],
        [{...january, paymentDate: '2028-02-29'}, newRate],
    ]) {
        assert.deepEqual(calculate(9, {...inputs, amount: '1000000', direction: 'gross'}), expected);
        assert.deepEqual(calculate(9, {...inputs, amount: String(expected.net), direction: 'net'}), {
            ...expected, possibleGross: '1,000,000원 (대표)\n999,980원'
        });
    }
});

test('December work paid in January uses the actual January payment date', () => {
    const payment = {...january, workDate: '2026-12-15', paymentDate: '2027-01-10'};
    assert.equal(calculate(9, payment).net, 978000);
    assert.equal(calculate(9, {...payment, amount: '978000', direction: 'net'}).gross, 1000000);
});

test('withholding requires a real payment date and an explicitly supported income type', () => {
    assert.throws(() => calculate(9), RangeError);
    for (const direction of ['gross', 'net']) {
        assert.throws(() => calculate(9, {direction, paymentDate: january.paymentDate}), /소득 유형/);
        for (const incomeType of ['', undefined, 'unsupported', 'salary', 'athlete']) {
            assert.throws(() => calculate(9, {...january, direction, incomeType}), RangeError);
        }
        for (const paymentDate of ['', undefined, '2027-02-29', '2026-13-01', '2027-1-1']) {
            assert.throws(() => calculate(9, {...january, direction, paymentDate}), RangeError);
        }
    }
});

test('medical services use the 1,000 won income tax threshold before local tax', () => {
    for (const paymentDate of ['2024-07-01', '2026-12-31', '2027-01-01']) {
        const inputs = {...medical, paymentDate, amount: '30000'};
        const expected = {gross: 30000, net: 30000, income: 0, local: 0, withholding: 0, rates: '소액 부징수'};
        assert.deepEqual(calculate(9, inputs), expected);
        assert.deepEqual(calculate(9, {...inputs, direction: 'net'}), expected);
    }
    assert.equal(calculate(9, {...medical, amount: '33333'}).net, 33333);
    const charged = calculate(9, {...medical, amount: '33334'});
    assert.equal(charged.income, 1000);
    assert.equal(charged.local, 100);
    assert.equal(charged.net, 32234);
    // 32,234 won is also attainable without withholding. Prefer the closest pre-truncation gross.
    assert.deepEqual(calculate(9, {...medical, direction: 'net', amount: '32234'}), {
        ...charged, possibleGross: '33,334원 (대표)\n32,234원 (소액 부징수 가능)'
    });
    assert.equal(calculate(9, {...medical, direction: 'net', amount: '32233'}).gross, 32233);
});

test('personal services stop using small-tax relief on the July 2024 payment boundary', () => {
    for (const incomeType of ['general', 'exception']) {
        const before = {incomeType, paymentDate: '2024-06-30'};
        const after = {incomeType, paymentDate: '2024-07-01'};
        assert.equal(calculate(9, {...before, amount: '30000'}).net, 30000);
        assert.equal(calculate(9, {...before, amount: '30000', direction: 'net'}).gross, 30000);
        assert.equal(calculate(9, {...before, amount: '33333'}).withholding, 0);
        assert.equal(calculate(9, {...before, amount: '33334'}).withholding, 1100);
        const charged = calculate(9, {...after, amount: '30000'});
        assert.equal(charged.net, 29010);
        assert.deepEqual(calculate(9, {...after, amount: '29010', direction: 'net'}), {
            ...charged, possibleGross: '30,000원 (대표)\n29,980원'
        });
    }
    assert.equal(calculate(9, {...january, amount: '30000'}).net, 29340);
    assert.equal(calculate(9, {...january, incomeType: 'exception', amount: '30000'}).net, 29010);
});

test('reverse lists all gross amounts at both ends of the small-tax overlap', () => {
    for (const inputs of [medical, {paymentDate: '2024-06-30', incomeType: 'general'}]) {
        for (const [net, gross, possibleGross] of [
            [32233, 32233, undefined],
            [32234, 33334, '33,334원 (대표)\n32,234원 (소액 부징수 가능)'],
            [32557, 33667, '33,667원 (대표)\n33,657원\n32,557원 (소액 부징수 가능)'],
            [33333, 34463, '34,463원 (대표)\n33,333원 (소액 부징수 가능)'],
            [33334, 34464, undefined],
        ]) {
            const result = calculate(9, {...inputs, direction: 'net', amount: String(net)});
            assert.equal(result.gross, gross);
            assert.equal(result.possibleGross, possibleGross);
            for (const line of possibleGross?.split('\n') ?? []) {
                const amount = line.split('원')[0].replaceAll(',', '');
                const forward = calculate(9, {...inputs, direction: 'gross', amount});
                assert.equal(forward.net, net);
                assert.equal(forward.withholding === 0, line.includes('소액 부징수 가능'));
                assert.equal(forward.possibleGross, undefined);
            }
        }
    }
});

test('truncation alone never implies small-tax relief or duplicate gross amounts', () => {
    for (const inputs of [medical, december, january]) {
        const amount = inputs === january ? '97800' : '96700';
        const result = calculate(9, {...inputs, direction: 'net', amount});
        assert.equal(result.possibleGross, '100,000원 (대표)\n99,980원');
        for (const small of ['0', '27']) {
            assert.equal(calculate(9, {...inputs, direction: 'net', amount: small}).possibleGross, undefined);
        }
    }
    const after = {paymentDate: '2024-07-01', incomeType: 'general'};
    assert.equal(calculate(9, {...after, direction: 'net', amount: '32557'}).possibleGross,
        '33,667원 (대표)\n33,657원');
});

test('reverse search corrects a 19 won gap after both tax truncations', () => {
    for (const [inputs, net, gross, income, local] of [
        [december, 60921, 62981, 1880, 180],
        [medical, 60921, 62981, 1880, 180],
        [january, 63081, 64481, 1280, 120],
    ]) {
        const result = calculate(9, {...inputs, amount: String(net), direction: 'net'});
        assert.equal(result.gross, gross);
        assert.equal(result.income, income);
        assert.equal(result.local, local);
        assert.equal(result.net, net);
        assert.deepEqual(calculate(9, {...inputs, amount: String(gross)}), result);
    }
});

test('both taxes truncate below ten won and reverse uses the closest matching gross', () => {
    for (const [inputs, gross, income, local] of [
        [december, 99999, 2990, 290], [december, 100000, 3000, 300],
        [january, 99999, 1990, 190], [january, 100000, 2000, 200],
    ]) {
        const result = calculate(9, {...inputs, amount: String(gross)});
        assert.equal(result.income, income);
        assert.equal(result.local, local);
        assert.equal(result.net, gross - income - local);
        assert.equal(calculate(9, {...inputs, amount: String(result.net), direction: 'net'}).net, result.net);
    }
    for (const inputs of [december, january]) {
        assert.equal(calculate(9, {...inputs, amount: '27', direction: 'net'}).gross, 27);
    }
    assert.equal(calculate(9, {...december, amount: '96700', direction: 'net'}).gross, 100000);
    assert.equal(calculate(9, {...january, amount: '97800', direction: 'net'}).gross, 100000);
});

test('average and tenure reuse', () => {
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
