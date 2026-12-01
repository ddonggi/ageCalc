'use strict';

const WON_FORMAT = new Intl.NumberFormat('ko-KR');
const AMOUNT_PATTERN = /^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/;

function readWon(value, label, {optional = false, positive = false, maxDigits = 15} = {}) {
    const text = String(value ?? '').trim();
    if (!text && optional) return 0n;
    const digits = text.replaceAll(',', '');
    if (!AMOUNT_PATTERN.test(text) || digits.length > maxDigits || (positive && BigInt(digits) === 0n)) {
        throw new Error(label + '에 ' + (positive ? '1원' : '0원') + ' 이상의 정수를 ' + maxDigits + '자리까지 입력해 주세요.');
    }
    return BigInt(digits);
}

function vatAmounts(value, mode) {
    const amount = readWon(value, '금액', {maxDigits: mode === 'total' ? 16 : 15});
    if (mode === 'supply') {
        const tax = (amount + 5n) / 10n;
        return {supply: amount, tax, total: amount + tax};
    }
    if (mode === 'total') {
        const tax = (amount + 5n) / 11n;
        return {supply: amount - tax, tax, total: amount};
    }
    throw new Error('입력할 금액의 종류를 선택해 주세요.');
}

function lotteryTax(value) {
    const gross = readWon(value, '당첨금', {positive: true});
    const taxable = gross <= 2000000n ? 0n : gross - 1000n;
    const upper = taxable > 300000000n ? taxable - 300000000n : 0n;
    const income = ((taxable - upper) * 20n + upper * 30n) / 1000n * 10n;
    const local = income / 100n * 10n;
    const withholding = income + local;
    return {taxable, income, local, withholding, receipt: gross - withholding};
}

const GIFT_DEDUCTIONS = new Map([
    ['spouse', 600000000n],
    ['ancestorAdult', 50000000n],
    ['ancestorMinor', 20000000n],
    ['descendant', 50000000n],
    ['relative', 10000000n],
    ['other', 0n],
]);

const GIFT_BRACKETS = [
    [3000000000n, 50n, 460000000n],
    [1000000000n, 40n, 160000000n],
    [500000000n, 30n, 60000000n],
    [100000000n, 20n, 10000000n],
    [0n, 10n, 0n],
];

function giftTax({
    amount, relationship, past, pastDeduction, otherDeduction, previousTax, timely = true,
}) {
    const current = readWon(amount, '이번 증여금', {positive: true});
    if (!GIFT_DEDUCTIONS.has(relationship)) {
        throw new Error('일반 현금 증여에 해당하는 관계를 선택해 주세요.');
    }
    const oldGift = readWon(past, '같은 증여자의 이전 증여금', {optional: true});
    const oldDeduction = readWon(pastDeduction, '같은 증여자의 이전 공제액', {optional: true});
    const anotherDeduction = readWon(otherDeduction, '다른 증여자의 이전 공제액', {optional: true});
    if (oldDeduction > oldGift) {
        throw new Error('같은 증여자의 이전 공제액은 그 증여자의 이전 증여금을 넘을 수 없습니다.');
    }

    const added = oldGift >= 10000000n ? oldGift : 0n;
    const priorBase = added > 0n ? added - oldDeduction : 0n;
    const oldTax = readWon(previousTax, '이전 증여의 산출세액', {optional: priorBase < 500000n});
    if (priorBase === 0n && oldTax > 0n) {
        throw new Error('합산하는 이전 증여의 과세표준이 있을 때 이전 산출세액을 입력해 주세요.');
    }

    const remaining = GIFT_DEDUCTIONS.get(relationship) - oldDeduction - anotherDeduction;
    const deduction = remaining <= 0n ? 0n : remaining < current ? remaining : current;
    const base = current - deduction + priorBase;
    if (base < 500000n) {
        return {added, deduction, base, assessed: 0n, previousCredit: 0n, filingCredit: 0n, payable: 0n};
    }

    const [, rate, progressiveDeduction] = GIFT_BRACKETS.find(([threshold]) => base > threshold);
    const assessed = base * rate / 100n - progressiveDeduction;
    const creditLimit = assessed * priorBase / base;
    const previousCredit = oldTax < creditLimit ? oldTax : creditLimit;
    const afterPreviousCredit = assessed - previousCredit;
    const filingCredit = timely ? afterPreviousCredit * 3n / 100n : 0n;
    const payable = (afterPreviousCredit - filingCredit) / 10n * 10n;
    return {added, deduction, base, assessed, previousCredit, filingCredit, payable};
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {vatAmounts, lotteryTax, giftTax};
}

if (typeof document !== 'undefined') {
    const form = document.getElementById('photo-tax-form');
    const result = document.getElementById('photo-tax-result');
    const heading = document.getElementById('photo-tax-answer');
    const error = document.getElementById('photo-tax-error');
    const calculators = {
        vat: () => vatAmounts(document.getElementById('photo-tax-amount').value, document.getElementById('photo-tax-mode').value),
        lottery: () => lotteryTax(document.getElementById('photo-tax-amount').value),
        gift: () => giftTax({
            amount: document.getElementById('photo-tax-amount').value,
            relationship: document.getElementById('photo-tax-relationship').value,
            past: document.getElementById('photo-tax-past').value,
            pastDeduction: document.getElementById('photo-tax-past-deduction').value,
            otherDeduction: document.getElementById('photo-tax-other-deduction').value,
            previousTax: document.getElementById('photo-tax-previous-tax').value,
            timely: document.getElementById('photo-tax-timely').checked,
        }),
    };

    function clearResult() {
        result.hidden = true;
        error.textContent = '';
    }

    form.addEventListener('input', clearResult);
    form.addEventListener('change', clearResult);
    form.addEventListener('submit', event => {
        event.preventDefault();
        clearResult();
        try {
            const amounts = calculators[form.dataset.calculator]();
            for (const field of result.querySelectorAll('[data-amount]')) {
                field.textContent = WON_FORMAT.format(amounts[field.dataset.amount]) + '원';
            }
            result.hidden = false;
            heading.focus();
        } catch (issue) {
            error.textContent = issue.message;
            error.focus();
        }
    });
    form.querySelector('fieldset').disabled = false;
}
