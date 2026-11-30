(() => {
    'use strict';
    const byId = id => document.getElementById(id);
    const form = byId('finance-form');
    const result = byId('finance-result');
    const number = id => byId(id).valueAsNumber;
    const format = new Intl.NumberFormat('ko-KR', {maximumFractionDigits: 4});
    const won = amount => format.format(amount) + '원';
    const tool = form.dataset.tool;
    const fragment = new URLSearchParams(location.hash.slice(1));

    function fragmentNumber(key, max) {
        const raw = fragment.get(key);
        if (raw === null || !/^\d{1,12}$/.test(raw) || Number(raw) > max) return null;
        return Number(raw);
    }

    function element(tag, value) {
        const item = document.createElement(tag);
        item.textContent = value;
        return item;
    }

    function amounts(id, labels, values) {
        byId(id).replaceChildren(...labels.flatMap((label, i) => [
            element('dt', label), element('dd', values[i])
        ]));
    }

    const questions = {
        discount: ['할인 전 가격 (원)', '할인율 (%)', 80000, 15, '할인 후 가격', '원'],
        original: ['할인 후 가격 (원)', '할인율 (%)', 68000, 15, '할인 전 가격', '원'],
        change: ['이전 값', '현재 값', 80, 100, '증감률', '%'],
        share: ['부분 값', '전체 값', 20, 80, '비중', '%'],
        part: ['전체 값', '비율 (%)', 80000, 15, '계산한 값', '']
    };

    if (tool === 'percentage_calculator') {
        byId('mode').addEventListener('change', () => {
            const mode = byId('mode').value;
            const [first, second, a, b] = questions[mode];
            byId('a-label').textContent = first;
            byId('b-label').textContent = second;
            byId('a').value = a;
            byId('b').value = b;
            byId('b').max = ['discount','original'].includes(mode) ? 100 : 1e12;
        });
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
            const rows = ['납입 원금','세전 이자','예상 세액','예상 만기 수령액'].map((label, i) => {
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
            if (!Number.isFinite(value)) throw Error('입력한 값의 범위를 줄여 주세요.');
            const [, , , , label, unit] = questions[mode];
            byId('percentage-answer').textContent = label + ' ' + format.format(value) + unit;
        },
        hourly_pay_calculator() {
            const values = wages(...['hours','minutes','hourly','allowance','deduction'].map(number));
            amounts('pay-rows', ['기본급','수당','공제','예상 지급액'], values.map(won));
        },
        savings_goal_calculator() {
            const [months, remaining, monthly] = goal(number('target'), number('saved'), byId('start').value, byId('end').value);
            amounts('goal-rows', ['목표일까지 납입 기회','더 모을 금액','월 저축액'], [months + '회', won(remaining), won(monthly)]);
            byId('interest-link').hash = new URLSearchParams({months, monthly}).toString();
        }
    };
    function invalidate() {
        result.hidden = true;
        byId('finance-error').textContent = '';
    }
    function onEdit() {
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
        try {
            calculators[tool]();
            result.hidden = false;
            byId('finance-heading').focus();
        } catch (error) {
            byId('finance-error').textContent = error.message;
        }
    });
    form.querySelector('fieldset').disabled = false;
})();
