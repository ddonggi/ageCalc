(() => {
    const form = document.getElementById('shift-form');
    const start = document.getElementById('shift-start');
    const target = document.getElementById('shift-target');
    const pattern = document.getElementById('shift-pattern');
    const result = document.getElementById('shift-result');
    const error = document.getElementById('shift-error');
    const answer = document.getElementById('shift-answer');
    const previous = document.getElementById('shift-prev');
    const next = document.getElementById('shift-next');
    const { parseIsoDate, formatIsoDate } = window.AgeCalcDateRules;

    function resetResult() {
        result.hidden = true;
        error.textContent = '';
    }

    function render() {
        resetResult();
        if (!form.reportValidity()) return;
        const shifts = pattern.value.split(',').map(label => label.trim());
        if (shifts.some(label => !label)) {
            error.textContent = '쉼표 사이에 빠진 근무 유형이 있습니다. 하루마다 근무 유형을 입력해 주세요.';
            pattern.focus();
            return;
        }
        const origin = parseIsoDate(start.value);
        const selected = parseIsoDate(target.value);
        const year = selected.getUTCFullYear();
        const month = selected.getUTCMonth();
        const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
        const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();

        function shiftOn(day) {
            const offset = (Date.UTC(year, month, day) - origin.getTime()) / 86400000;
            return shifts[((offset % shifts.length) + shifts.length) % shifts.length];
        }

        const body = document.getElementById('shift-days');
        body.replaceChildren();
        let row;
        for (let slot = 0; slot < Math.ceil((firstWeekday + days) / 7) * 7; slot++) {
            if (slot % 7 === 0) row = body.insertRow();
            const cell = row.insertCell();
            const day = slot - firstWeekday + 1;
            if (day < 1 || day > days) continue;
            cell.append(String(day));
            const label = document.createElement('span');
            label.textContent = shiftOn(day);
            cell.append(label);
            if (day === selected.getUTCDate()) cell.dataset.selected = '';
        }

        answer.textContent = year + '년 ' + (month + 1) + '월 ' + selected.getUTCDate() + '일 · ' + shiftOn(selected.getUTCDate());
        document.getElementById('shift-month').textContent = year + '년 ' + (month + 1) + '월 근무표';
        previous.disabled = year === 1000 && month === 0;
        next.disabled = year === 9999 && month === 11;
        result.hidden = false;
        answer.focus();
    }

    function moveMonth(delta) {
        const date = parseIsoDate(target.value);
        const day = date.getUTCDate();
        date.setUTCDate(1);
        date.setUTCMonth(date.getUTCMonth() + delta);
        const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
        date.setUTCDate(Math.min(day, lastDay));
        target.value = formatIsoDate(date);
        render();
    }

    form.addEventListener('input', resetResult);
    form.addEventListener('submit', event => {
        event.preventDefault();
        render();
    });
    previous.addEventListener('click', () => moveMonth(-1));
    next.addEventListener('click', () => moveMonth(1));
    form.querySelector('fieldset').disabled = false;
})();
