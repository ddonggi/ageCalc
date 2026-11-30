'use strict';

function interest(deposit, monthly, months, rate, taxRate) {
    // Rates have three decimal places. Round monetary fractions only at the won boundary.
    const rateUnits = BigInt(Math.round(rate * 1000));
    const taxUnits = BigInt(Math.round(taxRate * 1000));
    function roundedWon(numerator, denominator) {
        return Number((numerator + denominator / 2n) / denominator);
    }
    function maturity(principal, wonMonths) {
        const earned = roundedWon(wonMonths * rateUnits, 1200000n);
        const tax = roundedWon(BigInt(earned) * taxUnits, 100000n);
        return [principal, earned, tax, principal + earned - tax];
    }
    const term = BigInt(months);
    return [
        maturity(deposit, BigInt(deposit) * term),
        maturity(monthly * months, BigInt(monthly) * term * (term + 1n) / 2n)
    ];
}

function percent(mode, a, b) {
    switch (mode) {
    case 'part': return a * b / 100;
    case 'share':
        if (!b) throw Error('whole');
        return a / b * 100;
    case 'change':
        if (!a) throw Error('previous');
        return (b - a) / a * 100;
    case 'original':
        if (b >= 100) throw Error('original_rate');
        return a / (1 - b / 100);
    case 'discount':
        if (b > 100) throw Error('discount_rate');
        return a * (1 - b / 100);
    default: throw Error('mode');
    }
}

function wages(hours, minutes, hourly, allowance, deduction) {
    const basic = Math.round((hours * 60 + minutes) * hourly / 60);
    return [basic, allowance, deduction, basic + allowance - deduction];
}

function goal(target, saved, start, end) {
    if (!start || !end || end <= start) throw Error('date_order');
    const [year, month, day] = start.split('-').map(Number);
    const [endYear, endMonth, endDay] = end.split('-').map(Number);
    const lastDay = new Date(Date.UTC(endYear, endMonth, 0)).getUTCDate();
    const months = (endYear - year) * 12 + endMonth - month + Number(endDay > Math.min(day, lastDay));
    if (months > 600) throw Error('term');
    const remaining = Math.max(0, target - saved);
    return [months, remaining, Math.ceil(remaining / months)];
}

if (typeof module !== 'undefined') module.exports = {interest, percent, wages, goal};
