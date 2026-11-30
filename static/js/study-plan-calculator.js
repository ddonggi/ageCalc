(function () {
    'use strict';

    const dates = typeof module === 'object' && module.exports
        ? require('./date-rules.js') : window.AgeCalcDateRules;

    function readDate(value) {
        try {
            const parsed = dates.parseIsoDate(value);
            if (parsed.getUTCFullYear() >= 1000) return parsed;
        } catch {
            // Invalid dates share the same correction message as out-of-range years.
        }
        throw new Error('공부 시작일과 시험일을 유효한 네 자리 연도로 입력해 주세요.');
    }

    function examFromHash(hash) {
        const match = /^#exam=(\d{4}-\d{2}-\d{2})$/.exec(hash);
        if (!match) return '';
        try {
            readDate(match[1]);
            return match[1];
        } catch {
            return '';
        }
    }

    function makePlan(startValue, examValue, total, weekdays, reviewDays) {
        const start = readDate(startValue);
        const exam = readDate(examValue);
        const span = (exam - start) / 86400000;
        if (span <= 0) throw new Error('시험일은 공부 시작일보다 뒤여야 합니다.');
        if (!Number.isSafeInteger(total) || total < 1) throw new Error('남은 분량에 1 이상의 정수를 입력해 주세요.');
        if (!Number.isSafeInteger(reviewDays) || reviewDays < 0) throw new Error('복습일 수에 0 이상의 정수를 입력해 주세요.');

        // Offsets are relative to the starting weekday, even for partial weeks.
        const offsets = [];
        for (let i = 0; i < 7; i++) {
            if (weekdays.includes((start.getUTCDay() + i) % 7)) offsets.push(i);
        }
        if (!offsets.length) throw new Error('공부할 요일을 하나 이상 선택해 주세요.');
        const available = Math.floor(span / 7) * offsets.length + offsets.filter(day => day < span % 7).length;
        if (!available) throw new Error('선택한 기간에 공부할 요일이 없습니다. 기간이나 요일을 바꿔 주세요.');
        const workdays = available - reviewDays;
        if (workdays < 1) throw new Error('새 진도를 나갈 날이 하루 이상 남도록 복습일 수를 줄여 주세요.');
        const base = Math.floor(total / workdays);
        const extra = total % workdays;

        function row(index) {
            const offset = 7 * Math.floor(index / offsets.length) + offsets[index % offsets.length];
            const date = dates.addUtcDays(start, offset);
            const review = index >= workdays;
            const amount = review ? 0 : base + Number(index < extra);
            const completedDays = Math.min(index + 1, workdays);
            const cumulative = base * completedDays + Math.min(completedDays, extra);
            return { date: dates.formatIsoDate(date), weekday: date.getUTCDay(), review, amount, cumulative };
        }
        return { available, workdays, base, extra, row };
    }

    if (typeof module === 'object' && module.exports) {
        module.exports = { makePlan, examFromHash };
        return;
    }

    const byId = id => document.getElementById(id);
    const form = byId('study-form');
    const result = byId('study-result');
    const summary = byId('study-summary');
    const body = byId('study-rows');
    const previous = byId('study-prev');
    const next = byId('study-next');
    const pageSize = 28;
    let plan;
    let page;
    let unit;

    function showPage() {
        const first = page * pageSize;
        const end = Math.min(plan.available, first + pageSize);
        const rows = document.createDocumentFragment();
        for (let i = first; i < end; i++) {
            const day = plan.row(i);
            const tr = document.createElement('tr');
            const heading = document.createElement('th');
            heading.scope = 'row';
            heading.textContent = day.date + ' (' + '일월화수목금토'[day.weekday] + ')';
            tr.append(heading);
            tr.insertCell().textContent = day.review ? '복습' : day.amount.toLocaleString('ko-KR') + unit;
            tr.insertCell().textContent = day.cumulative.toLocaleString('ko-KR') + unit;
            rows.append(tr);
        }
        body.replaceChildren(rows);
        byId('study-range').textContent = '전체 ' + plan.available + '일 중 ' + (first + 1) + '일째부터 ' + end + '일째까지';
        byId('study-pages').hidden = plan.available <= pageSize;
        previous.disabled = page === 0;
        next.disabled = end === plan.available;
    }

    form.addEventListener('input', () => {
        result.hidden = true;
        byId('study-error').textContent = '';
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        result.hidden = true;
        byId('study-error').textContent = '';
        try {
            const days = Array.from(form.querySelectorAll('.study-weekday:checked'), input => Number(input.value));
            plan = makePlan(byId('study-start').value, byId('study-exam').value,
                byId('study-total').valueAsNumber, days, byId('study-review').valueAsNumber);
        } catch (error) {
            byId('study-error').textContent = error.message;
            return;
        }
        unit = byId('study-unit').value;
        const amount = plan.extra ? plan.base + '–' + (plan.base + 1) : String(plan.base);
        summary.textContent = '진도 ' + plan.workdays + '일 · 하루 ' + amount + unit;
        page = 0;
        showPage();
        result.hidden = false;
        summary.focus();
    });
    previous.addEventListener('click', () => { page--; showPage(); byId('study-range').focus(); });
    next.addEventListener('click', () => { page++; showPage(); byId('study-range').focus(); });
    const exam = examFromHash(window.location.hash);
    if (exam) byId('study-exam').value = exam;
    form.querySelector('fieldset').disabled = false;
})();
