'use strict';

(() => {
    const maxPay = 1000000000;

    // Use integer rate numerators and truncate the calculated premium at ten won.
    function premium(base, numerator, denominator) {
        return Math.floor(base * numerator / (10 * denominator)) * 10;
    }

    function insurance(base, month, trainingRate = 0, industryRate = null) {
        if (!Number.isSafeInteger(base) || base < 1 || base > maxPay ||
            !Number.isInteger(month) || month < 1 || month > 12) {
            throw new RangeError('지원하는 2026년 적용 월과 월 보수를 확인하세요.');
        }

        const pensionMin = month < 7 ? 400000 : 410000;
        const pensionMax = month < 7 ? 6370000 : 6590000;
        const pensionBase = Math.min(pensionMax, Math.max(pensionMin, Math.floor(base / 1000) * 1000));
        const pension = premium(pensionBase, 475, 10000);
        const health = Math.min(4591740, Math.max(10080, premium(base, 719, 20000)));
        const care = premium(health, 9448, 71900);
        const employment = premium(base, 9, 1000);
        const employmentTraining = premium(base, trainingRate, 10000);
        const accident = industryRate === null ? null : premium(base, industryRate * 10 + 6, 10000);
        const workerTotal = pension + health + care + employment;
        const employerTotal = accident === null ? null : workerTotal + employmentTraining + accident;
        return { pension, health, care, employment, employmentTraining, accident, workerTotal, employerTotal };
    }

    function salary(mode, amount, month, exempt, incomeTax, localTax) {
        const monthly = mode === 'annual' ? Math.round(amount / 12) : amount;
        const annual = mode === 'annual' ? amount : amount * 12;
        if (!Number.isSafeInteger(amount) || amount > maxPay || monthly < 1) {
            throw new RangeError('세전 월급이 1원 이상이 되도록 급여를 입력하세요.');
        }
        if (!Number.isSafeInteger(exempt) || exempt < 0 || exempt > monthly) {
            throw new RangeError('월 비과세액은 세전 월급 이하로 입력하세요.');
        }
        const taxable = monthly - exempt;
        if (taxable < 1) {
            throw new RangeError('비과세액을 제외한 월 보수가 1원 이상이어야 일반 직장가입자 보험료를 추정할 수 있습니다.');
        }
        const premiums = insurance(taxable, month);
        const afterInsurance = monthly - premiums.workerTotal;
        if (afterInsurance < 0) {
            throw new RangeError('입력한 월급이 예상 보험료보다 적습니다. 급여와 가입 조건을 확인해 주세요.');
        }
        const withholding = incomeTax === null || localTax === null ? null : incomeTax + localTax;
        if ([incomeTax, localTax].some(value => value !== null && (
            !Number.isSafeInteger(value) || value < 0 || value > afterInsurance
        )) || withholding > afterInsurance) {
            throw new RangeError('소득세와 지방소득세 합계는 보험료를 뺀 월급 이하여야 합니다.');
        }
        const takeHome = withholding === null ? null : afterInsurance - withholding;
        return { annual, monthly, taxable, premiums, afterInsurance, withholding, incomeTax, localTax, takeHome };
    }

    if (typeof module !== 'undefined') {
        module.exports = { insurance, salary };
        return;
    }

    const form = document.querySelector('[data-photo-pay]');
    if (!form) return;
    const result = document.querySelector('#photo-pay-result');
    const status = document.querySelector('#photo-pay-status');
    const won = new Intl.NumberFormat('ko-KR');

    function render(values) {
        for (const output of result.querySelectorAll('[data-pay-output]')) {
            const value = values[output.dataset.payOutput];
            output.textContent = value === null || value === undefined ? '—' : won.format(value) + '원';
        }
    }

    form.addEventListener('input', () => {
        result.hidden = true;
        status.textContent = '';
    });

    form.addEventListener('submit', event => {
        event.preventDefault();
        const fields = form.elements;
        const month = Number(fields.month.value);
        try {
            if (form.dataset.photoPay === 'insurance') {
                const industry = fields.industry.value === '' ? null : Number(fields.industry.value);
                const values = insurance(fields.amount.valueAsNumber, month, Number(fields.training.value), industry);
                render({ ...values, employerEmployment: values.employment + values.employmentTraining });
                status.textContent = industry === null
                    ? '근로자 부담액을 계산했습니다. 업종을 선택하면 산재보험료와 사업주 총액도 표시됩니다.'
                    : '월 보험료를 계산했습니다.';
            } else {
                const incomeTax = fields.incomeTax.value === '' ? null : fields.incomeTax.valueAsNumber;
                const localTax = fields.localTax.value === '' ? null : fields.localTax.valueAsNumber;
                const values = salary(fields.mode.value, fields.amount.valueAsNumber, month,
                    fields.exempt.valueAsNumber, incomeTax, localTax);
                render({ ...values.premiums, ...values });
                status.textContent = values.takeHome === null
                    ? '보험료 공제 후 금액을 계산했습니다. 소득세와 지방소득세를 모두 입력하면 예상 실수령액이 표시됩니다.'
                    : '입력한 세금을 반영해 예상 월 실수령액을 계산했습니다.';
            }
            result.hidden = false;
            document.querySelector('#photo-pay-result-heading').focus();
        } catch (error) {
            if (!(error instanceof RangeError)) throw error;
            status.textContent = error.message;
            result.hidden = true;
        }
    });
    for (const fieldset of form.querySelectorAll('fieldset')) fieldset.disabled = false;
})();
