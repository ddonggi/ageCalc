'use strict';

function durationSeconds(value) {
    const match = /^(\d{1,4})(?::([0-5]\d))?$/.exec(value.trim());
    if (!match) throw new Error('시간을 분 또는 분:초로 입력해 주세요. 30초는 0:30입니다.');
    return Number(match[1]) * 60 + Number(match[2] || 0);
}

function presentationPlan(totalTime, questionTime, slides) {
    const total = durationSeconds(totalTime);
    const questions = durationSeconds(questionTime);
    if (total < 1 || total > 86400) throw new Error('전체 제한 시간은 1초부터 24시간까지 입력할 수 있습니다.');
    if (questions >= total) throw new Error('질의응답 시간을 줄여 슬라이드에 쓸 시간을 남겨 주세요.');
    if (!Number.isSafeInteger(slides) || slides < 1) throw new Error('발표할 슬라이드 수를 1 이상의 정수로 입력해 주세요.');
    const available = total - questions;
    if (slides > available) throw new Error('장마다 1초 이상 배정하려면 슬라이드 수를 줄이거나 발표 시간을 늘려 주세요.');
    const each = Math.floor(available / slides);
    const extra = available % slides;
    function slide(number) {
        const seconds = each + Number(number <= extra);
        const deadline = number * each + Math.min(number, extra);
        return {seconds, deadline};
    }
    return {available, questions, total, slides, slide};
}

function elapsed(seconds) {
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

if (typeof module !== 'undefined' && module.exports) module.exports = {presentationPlan, elapsed};

if (typeof document !== 'undefined') {
    const form = document.getElementById('presentation-form');
    const result = document.getElementById('presentation-result');
    const heading = document.getElementById('presentation-answer');
    const error = document.getElementById('presentation-error');
    const previous = document.getElementById('presentation-prev');
    const next = document.getElementById('presentation-next');
    const pageSize = 25;
    let plan;
    let first;

    function showRows() {
        const last = Math.min(plan.slides, first + pageSize - 1);
        const body = document.getElementById('presentation-rows');
        body.replaceChildren();
        for (let n = first; n <= last; n++) {
            const {seconds, deadline} = plan.slide(n);
            const row = body.insertRow();
            const label = document.createElement('th');
            label.scope = 'row';
            label.textContent = n + '장';
            row.append(label);
            row.insertCell().textContent = elapsed(seconds);
            row.insertCell().textContent = elapsed(deadline);
        }
        document.getElementById('presentation-range').textContent = first + '장부터 ' + last + '장까지 · 전체 ' + plan.slides + '장';
        document.getElementById('presentation-pages').hidden = plan.slides <= pageSize;
        previous.disabled = first === 1;
        next.disabled = last === plan.slides;
    }

    form.querySelector('fieldset').disabled = false;
    form.addEventListener('input', () => {
        result.hidden = true;
        error.textContent = '';
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        error.textContent = '';
        try {
            plan = presentationPlan(document.getElementById('presentation-total').value,
                document.getElementById('presentation-questions').value,
                document.getElementById('presentation-slides').valueAsNumber);
            first = 1;
            heading.textContent = '발표 ' + elapsed(plan.available) + ' · 질의응답 ' + elapsed(plan.questions);
            document.getElementById('presentation-finish').textContent = '마지막 슬라이드 종료 ' + elapsed(plan.available)
                + ' / 전체 일정 종료 ' + elapsed(plan.total) + ' (분:초)';
            showRows();
            result.hidden = false;
            heading.focus();
        } catch (issue) {
            result.hidden = true;
            error.textContent = issue.message;
            error.focus();
        }
    });
    function movePage(offset) {
        first += offset;
        showRows();
        document.getElementById('presentation-range').focus();
    }
    previous.addEventListener('click', () => movePage(-pageSize));
    next.addEventListener('click', () => movePage(pageSize));
}
