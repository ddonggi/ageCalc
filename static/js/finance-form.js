(() => {
    'use strict';
    const byId = id => document.getElementById(id);
    const form = byId('finance-form');
    const result = byId('finance-result');
    const number = id => byId(id).valueAsNumber;
    const config = byId('finance-copy');
    const copy = config ? JSON.parse(config.textContent) : null;
    const locale = document.documentElement.lang;
    const format = new Intl.NumberFormat(locale, {maximumFractionDigits: 4});
    const currency = new Intl.NumberFormat(locale, {
        style: 'currency', currency: 'KRW', currencyDisplay: 'code', maximumFractionDigits: 4
    });
    const percentFormat = new Intl.NumberFormat(locale, {style: 'percent', maximumFractionDigits: 4});
    const won = amount => copy ? currency.format(amount) : format.format(amount) + '원';
    const tool = form.dataset.tool;
    const fragment = new URLSearchParams(location.hash.slice(1));
    const goalMode = byId('goal-mode');
    const dateMode = () => goalMode?.value === 'date';
    const goalDateCopy = goalMode ? JSON.parse(byId('goal-date-copy').textContent) : null;
    const interestLink = byId('interest-link');
    const interestHref = interestLink?.getAttribute('href');
    const nativeValidation = !form.noValidate;
    const goalDateFormat = goalMode && new Intl.DateTimeFormat(locale, {
        calendar: 'gregory', timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric'
    });

    function fragmentNumber(key, max) {
        const raw = fragment.get(key);
        if (raw === null || !/^\d{1,12}$/.test(raw) || Number(raw) > max) return null;
        return Number(raw);
    }

    function element(tag, value) {
        const item = document.createElement(tag);
        item.append(value);
        return item;
    }

    function amounts(id, labels, values) {
        byId(id).replaceChildren(...labels.flatMap((label, i) => [
            element('dt', label), element('dd', values[i])
        ]));
    }

    const examples = {
        discount: [80000, 15], original: [68000, 15], change: [80, 100],
        share: [20, 80], part: [80000, 15]
    };
    const questions = copy ? copy.modes : {
        discount: {a: '할인 전 가격 (원)', b: '할인율 (%)', result: '할인 후 가격'},
        original: {a: '할인 후 가격 (원)', b: '할인율 (%)', result: '할인 전 가격'},
        change: {a: '이전 값', b: '현재 값', result: '증감률'},
        share: {a: '부분 값', b: '전체 값', result: '비중'},
        part: {a: '전체 값', b: '비율 (%)', result: '계산한 값'}
    };
    const errors = copy ? copy.errors : {
        whole: '전체 값은 0보다 커야 합니다.',
        previous: '이전 값이 0이면 증감률을 계산할 수 없습니다.',
        original_rate: '원래 가격을 구하려면 할인율을 100% 미만으로 입력하세요.',
        discount_rate: '할인율은 100% 이하여야 합니다.',
        mode: '계산할 질문을 선택하세요.',
        date_order: '목표 날짜는 첫 납입일 이후로 정해 주세요.',
        term: '목표 기간은 600개월 이내로 정해 주세요.',
        range: '입력한 값의 범위를 줄여 주세요.',
        invalid_parameters: '입력값을 확인해 주세요.'
    };

    if (tool === 'percentage_calculator') {
        byId('mode').addEventListener('change', () => {
            const mode = byId('mode').value;
            const [a, b] = examples[mode];
            byId('a-label').textContent = questions[mode].a;
            byId('b-label').textContent = questions[mode].b;
            byId('a').value = a;
            byId('b').value = b;
            byId('b').max = ['discount','original'].includes(mode) ? 100 : 1e12;
        });
    }
    if (tool === 'savings_goal_calculator' && !byId('start').value) {
        const now = new Date();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        byId('start').value = [now.getFullYear(), month, day].join('-');
    }
    function updateGoalMode() {
        const isDate = dateMode();
        const end = byId('end');
        const monthly = byId('goal-monthly');
        end.closest('label').hidden = end.disabled = isDate;
        monthly.closest('label').hidden = monthly.disabled = !isDate;
        byId('goal-monthly-help').hidden = isDate;
        byId('goal-date-help').hidden = !isDate;
        form.noValidate = isDate || !nativeValidation;
    }
    if (goalMode) {
        updateGoalMode();
        goalMode.addEventListener('input', updateGoalMode);
        goalMode.addEventListener('change', updateGoalMode);
    }
    if (tool === 'hourly_pay_calculator') {
        const minutes = fragmentNumber('minutes', 10080);
        if (minutes !== null) {
            byId('hours').value = Math.floor(minutes / 60);
            byId('minutes').value = minutes % 60;
        }
    }
    if (tool === 'deposit_interest_calculator') {
        const months = fragmentNumber('months', 600);
        const monthly = fragmentNumber('monthly', 1e11);
        if (months && monthly !== null) {
            byId('months').value = months;
            byId('monthly').value = monthly;
        }
    }
    if (location.hash && (fragment.has('minutes') || fragment.has('monthly'))) {
        history.replaceState(history.state, '', location.pathname + location.search);
    }
    const calculators = {
        deposit_interest_calculator() {
            const [deposit, savings] = interest(...['deposit','monthly','months','rate','tax'].map(number));
            const labels = copy ? copy.results : ['납입 원금','세전 이자','예상 세액','예상 만기 수령액'];
            const rows = labels.map((label, i) => {
                const row = document.createElement('tr');
                const heading = element('th', label);
                heading.scope = 'row';
                row.append(heading, element('td', won(deposit[i])), element('td', won(savings[i])));
                return row;
            });
            byId('interest-rows').replaceChildren(...rows);
        },
        percentage_calculator() {
            const mode = byId('mode').value;
            const value = percent(mode, number('a'), number('b'));
            if (!Number.isFinite(value)) throw Error('range');
            let answer = format.format(value);
            if (mode === 'discount' || mode === 'original') answer = won(value);
            if (mode === 'change' || mode === 'share') answer = percentFormat.format(value / 100);
            byId('percentage-answer').textContent = questions[mode].result + ' ' + answer;
        },
        hourly_pay_calculator() {
            const values = wages(...['hours','minutes','hourly','allowance','deduction'].map(number));
            amounts('pay-rows', copy ? copy.results : ['기본급','수당','공제','예상 지급액'], values.map(won));
        },
        savings_goal_calculator() {
            if (dateMode()) {
                const {status, count, date} = goalDate(number('target'), number('saved'), number('goal-monthly'), byId('start').value);
                if (status === 'already_reached') {
                    const message = byId('goal-status');
                    message.textContent = goalDateCopy.already_reached;
                    message.hidden = false;
                    amounts('goal-rows', [goalDateCopy.count], [format.format(count)]);
                    return;
                }
                if (status !== 'projected') throw Error(status);
                const day = element('time', goalDateFormat.format(new Date(date + 'T00:00:00Z')));
                day.dateTime = date;
                amounts('goal-rows', [goalDateCopy.date, goalDateCopy.count], [day, format.format(count)]);
                return;
            }
            const [months, remaining, monthly] = goal(number('target'), number('saved'), byId('start').value, byId('end').value);
            amounts('goal-rows', copy ? copy.results : ['목표일까지 납입 기회','더 모을 금액','월 저축액'], [copy ? format.format(months) : months + '회', won(remaining), won(monthly)]);
            if (interestLink) {
                interestLink.hash = new URLSearchParams({months, monthly}).toString();
                interestLink.hidden = false;
            }
        }
    };
    function invalidate() {
        result.hidden = true;
        byId('finance-error').textContent = '';
        if (goalMode) {
            byId('goal-rows').replaceChildren();
            const message = byId('goal-status');
            message.textContent = '';
            message.hidden = true;
            if (interestLink) {
                interestLink.setAttribute('href', interestHref);
                interestLink.hidden = true;
            }
        }
    }
    function onEdit() {
        const previousInvalid = form.querySelector('[aria-invalid]');
        if (previousInvalid) {
            previousInvalid.removeAttribute('aria-invalid');
            if (previousInvalid.id === 'goal-monthly') {
                previousInvalid.setAttribute('aria-describedby', 'goal-date-help');
            } else {
                previousInvalid.removeAttribute('aria-describedby');
            }
        }
        if (tool === 'deposit_interest_calculator' && form.checkValidity()) {
            calculators.deposit_interest_calculator();
            result.hidden = false;
            return;
        }
        invalidate();
    }
    form.addEventListener('input', onEdit);
    form.addEventListener('change', onEdit);
    form.addEventListener('submit', event => {
        event.preventDefault();
        invalidate();
        if (form.noValidate && !form.checkValidity()) {
            const invalid = form.querySelector('input:invalid');
            invalid.setAttribute('aria-invalid', 'true');
            invalid.setAttribute('aria-describedby',
                invalid.id === 'goal-monthly' ? 'goal-date-help finance-error' : 'finance-error');
            byId('finance-error').textContent = dateMode() ? goalDateCopy.invalid_parameters
                : invalid.validity.valueMissing ? copy.required : errors.invalid_parameters;
            invalid.focus();
            return;
        }
        try {
            calculators[tool]();
            result.hidden = false;
            byId('finance-heading').focus();
        } catch (error) {
            const activeErrors = dateMode() ? goalDateCopy : errors;
            byId('finance-error').textContent = activeErrors[error.message] || activeErrors.invalid_parameters;
        }
    });
    form.querySelector('fieldset').disabled = false;
})();
