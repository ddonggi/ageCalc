'use strict';

(() => {
    const maxPay = 1000000000;

    // Use integer rate numerators and truncate the calculated premium at ten won.
    function premium(base, numerator, denominator) {
        return Math.floor(base * numerator / (10 * denominator)) * 10;
    }

    function insurance(base, month, trainingRate = 0, industryRate = null) {
        // Numeric months belong to the original 2026-only API. Forms always send YYYY-MM.
        const period = Number.isInteger(month) && month >= 1 && month <= 12
            ? '2026-' + String(month).padStart(2, '0') : month;
        if (typeof period !== 'string' || !/^(2026-(0[1-9]|1[0-2])|2027-0[1-6])$/.test(period)) {
            throw new RangeError('보험료 적용 월은 2026년 1월부터 2027년 6월까지 선택할 수 있습니다.');
        }
        if (!Number.isSafeInteger(base) || base < 1 || base > maxPay) {
            throw new RangeError('월 보수는 1원부터 10억 원까지 입력하세요.');
        }

        const is2027 = period >= '2027-01';
        const [pensionMin, pensionMax] = period < '2026-07' ? [400000, 6370000] : [410000, 6590000];
        const pensionBase = Math.min(pensionMax, Math.max(pensionMin, Math.floor(base / 1000) * 1000));
        const pension = premium(pensionBase, is2027 ? 500 : 475, 10000);
        // Rates in millionths of income. The employee pays half of health insurance.
        const healthRate = 71900;
        const careRate = is2027 ? 9994 : 9448;
        const uncappedHealth = premium(base, healthRate, 2000000);
        const health = is2027 ? uncappedHealth : Math.min(4591740, Math.max(10080, uncappedHealth));

        // 노인장기요양보험법 제9조·부칙 제3조. Round the ratio before truncating the premium.
        const care = period < '2026-11'
            ? premium(health, careRate, healthRate)
            : premium(health, Math.round(careRate * 10000 / healthRate), 10000);
        if (is2027) {
            return {
                pension, health, care, healthLimitsPending: true,
                employment: null, employmentTraining: null, accident: null,
                workerTotal: null, employerTotal: null,
            };
        }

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
        const afterInsurance = premiums.workerTotal === null ? null : monthly - premiums.workerTotal;
        if (afterInsurance !== null && afterInsurance < 0) {
            throw new RangeError('입력한 월급이 예상 보험료보다 적습니다. 급여와 가입 조건을 확인해 주세요.');
        }
        const withholding = incomeTax === null || localTax === null ? null : incomeTax + localTax;
        const taxLimit = afterInsurance ?? monthly;
        if ([incomeTax, localTax].some(value => value !== null && (
            !Number.isSafeInteger(value) || value < 0 || value > taxLimit
        )) || withholding > taxLimit) {
            throw new RangeError(afterInsurance === null
                ? '소득세와 지방소득세 합계는 세전 월급 이하여야 합니다.'
                : '소득세와 지방소득세 합계는 보험료를 뺀 월급 이하여야 합니다.');
        }
        const takeHome = afterInsurance === null || withholding === null ? null : afterInsurance - withholding;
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

    function render(values, message) {
        status.textContent = values.healthLimitsPending ? pendingMessage : message;
        for (const output of result.querySelectorAll('[data-pay-output]')) {
            const key = output.dataset.payOutput;
            const value = values[key];
            if (key === 'incomeTax' || key === 'localTax') {
                output.textContent = value === null ? '미입력' : won.format(value) + '원';
            } else if (value == null) {
                output.textContent = values.healthLimitsPending ? '미확인' : '—';
            } else {
                const preview = values.healthLimitsPending && (key === 'health' || key === 'care');
                output.textContent = won.format(value) + (preview ? '원 (참고 · 상하한 미확인)' : '원');
            }
        }
    }

    const fields = form.elements;
    const pendingMessage = '건강보험과 장기요양은 상·하한을 적용하지 않은 참고액입니다. 미확인 항목이 포함된 합계는 계산하지 않습니다.';

    function updatePeriod() {
        const pending = fields.month.value.startsWith('2027-');
        for (const item of form.querySelectorAll('[data-pay-2026]')) item.hidden = pending;
        form.querySelector('[data-pay-pending]').hidden = !pending;
    }

    form.addEventListener('input', () => {
        result.hidden = true;
        status.textContent = '';
    });
    fields.month.addEventListener('change', updatePeriod);
    updatePeriod();

    form.addEventListener('submit', event => {
        event.preventDefault();
        const month = fields.month.value;
        try {
            if (form.dataset.photoPay === 'insurance') {
                const industry = fields.industry.value === '' ? null : Number(fields.industry.value);
                const values = insurance(fields.amount.valueAsNumber, month, Number(fields.training.value), industry);
                const employerEmployment = values.employment === null ? null : values.employment + values.employmentTraining;
                render({ ...values, employerEmployment }, industry === null
                    ? '근로자 부담액을 계산했습니다. 업종을 선택하면 산재보험료와 사업주 총액도 표시됩니다.'
                    : '월 보험료를 계산했습니다.');
            } else {
                const incomeTax = fields.incomeTax.value === '' ? null : fields.incomeTax.valueAsNumber;
                const localTax = fields.localTax.value === '' ? null : fields.localTax.valueAsNumber;
                const values = salary(fields.mode.value, fields.amount.valueAsNumber, month,
                    fields.exempt.valueAsNumber, incomeTax, localTax);
                render({ ...values.premiums, ...values }, values.takeHome === null
                    ? '보험료 공제 후 금액을 계산했습니다. 소득세와 지방소득세를 모두 입력하면 예상 실수령액이 표시됩니다.'
                    : '입력한 세금을 반영해 예상 월 실수령액을 계산했습니다.');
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
