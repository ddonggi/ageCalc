const test = require('node:test');
const assert = require('node:assert/strict');
const {vatAmounts, lotteryTax, giftTax} = require('../static/js/photo-tax.js');

test('VAT converts both ways and keeps the inclusive amount intact after rounding', () => {
    const expected = {supply: 100000n, tax: 10000n, total: 110000n};
    assert.deepEqual(vatAmounts('100,000', 'supply'), expected);
    assert.deepEqual(vatAmounts('110000', 'total'), expected);
    assert.deepEqual(vatAmounts('15', 'supply'), {supply: 15n, tax: 2n, total: 17n});
    assert.deepEqual(vatAmounts('115', 'total'), {supply: 105n, tax: 10n, total: 115n});
    const maximumSupply = vatAmounts('999999999999999', 'supply');
    assert.deepEqual(vatAmounts('1,099,999,999,999,999', 'total'), maximumSupply);
    assert.deepEqual(vatAmounts('0', 'total'), {supply: 0n, tax: 0n, total: 0n});
});

test('lottery tests the gross exemption and net marginal thresholds for one game', () => {
    assert.equal(lotteryTax('2000000').withholding, 0n);
    assert.deepEqual(lotteryTax('2000001'), {
        taxable: 1999001n, income: 399800n, local: 39980n, withholding: 439780n, receipt: 1560221n,
    });
    assert.equal(lotteryTax('300001000').income, 60000000n);
    assert.equal(lotteryTax('300002000').income, 60000300n);
    assert.equal(lotteryTax('1000000000').receipt, 703000330n);
    assert.equal(lotteryTax('5000').receipt, 5000n);
});

test('gift deductions reflect the recipient relationship and the statutory minimum tax base', () => {
    const gift = (amount, relationship, details = {}) => giftTax({amount, relationship, ...details});
    assert.equal(gift('600000000', 'spouse').payable, 0n);
    assert.equal(gift('50000000', 'ancestorAdult').deduction, 50000000n);
    assert.equal(gift('50000000', 'ancestorMinor').payable, 2910000n);
    assert.equal(gift('50000000', 'descendant').payable, 0n);
    assert.equal(gift('10000000', 'relative').payable, 0n);
    assert.equal(gift('499999', 'other').payable, 0n);
    assert.equal(gift('500000', 'other').payable, 48500n);
});

test('gift brackets use the marginal rate and deduction for the cumulative tax base', () => {
    const boundaries = [
        ['100000000', 10000000n], ['100000100', 10000020n],
        ['500000000', 90000000n], ['500000100', 90000030n],
        ['1000000000', 240000000n], ['1000000100', 240000040n],
        ['3000000000', 1040000000n], ['3000000100', 1040000050n],
    ];
    for (const [amount, assessed] of boundaries) {
        assert.equal(giftTax({amount, relationship: 'other', timely: false}).assessed, assessed);
    }
});

test('gift aggregation, past deductions and statutory prior-tax credit are separate', () => {
    const current = {amount: '50000000', relationship: 'ancestorAdult', pastDeduction: '9999999'};
    assert.deepEqual(giftTax({...current, past: '9999999'}), {
        added: 0n, deduction: 40000001n, base: 9999999n, assessed: 999999n,
        previousCredit: 0n, filingCredit: 29999n, payable: 970000n,
    });
    assert.equal(giftTax({...current, past: '10000000', pastDeduction: '10000000'}).added, 10000000n);
    assert.equal(giftTax({...current, otherDeduction: '40000000', past: '9999999'}).base, 49999999n);
    assert.deepEqual(giftTax({
        amount: '333600000', relationship: 'ancestorAdult', past: '70000000',
        pastDeduction: '50000000', previousTax: '2000000',
    }), {
        added: 70000000n, deduction: 0n, base: 353600000n, assessed: 60720000n,
        previousCredit: 2000000n, filingCredit: 1761600n, payable: 56958400n,
    });
    assert.equal(giftTax({
        amount: '10000000', relationship: 'other', past: '10000000',
        previousTax: '1200000', timely: false,
    }).previousCredit, 1000000n);
});

test('tax tools reject incomplete or malformed amounts and inconsistent prior gifts', () => {
    for (const text of ['', '12,34', '-1', '1.5', '1e6', '1000000000000000']) {
        assert.throws(() => vatAmounts(text, 'supply'));
        assert.throws(() => lotteryTax(text));
        assert.throws(() => giftTax({amount: text, relationship: 'other'}));
    }
    assert.throws(() => lotteryTax('0'));
    assert.throws(() => giftTax({amount: '1000000', relationship: 'skipGeneration'}));
    assert.throws(() => giftTax({amount: '1000000', relationship: 'spouse', pastDeduction: '1'}));
    assert.throws(() => giftTax({amount: '1000000', relationship: 'other', past: '10000000'}));
});
