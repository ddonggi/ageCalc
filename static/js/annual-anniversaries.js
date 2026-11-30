(function (dates) {
    'use strict';

    function eventOn(original, years, today, kind) {
        const target = new Date(original);
        target.setUTCFullYear(original.getUTCFullYear() + years);
        // February 29 rolls forward to March 1 in ordinary years.
        if (target.getUTCFullYear() > 9999) return null;
        return {
            kind, years, date: dates.formatIsoDate(target),
            weekday: '일월화수목금토'[target.getUTCDay()],
            days: (target - today) / 86400000
        };
    }

    function annualEvents(input, todayText, kind) {
        const original = dates.parseIsoDate(input);
        const today = dates.parseIsoDate(todayText);
        if (original.getUTCFullYear() < 1000 || original > today) {
            throw new Error('기준일 이전 또는 기준일과 같은 날짜를 입력하세요.');
        }
        let years = Math.max(1, today.getUTCFullYear() - original.getUTCFullYear());
        let next = eventOn(original, years, today, kind);
        if (next && next.days < 0) next = eventOn(original, ++years, today, kind);
        if (kind !== 'wedding-anniversary') return next ? [next] : [];
        const milestones = new Set([1, 5, 10, 15, 20, 25, 30, 40, 50, 60]);
        if (next) milestones.add(next.years);
        return Array.from(milestones, age => eventOn(original, age, today, kind))
            .filter(Boolean).sort((a, b) => a.years - b.years);
    }

    function anniversaryPlan(values, todayText) {
        if (values.birth && values.adoption && values.birth > values.adoption) {
            throw new Error('입양일은 생일이나 그 이후 날짜로 입력하세요.');
        }
        const events = [];
        for (const [input, kind] of [
            [values.wedding, 'wedding-anniversary'],
            [values.birth, 'pet-birthday'],
            [values.adoption, 'pet-adoption']
        ]) {
            if (input) events.push(...annualEvents(input, todayText, kind));
        }
        if (!values.wedding && !values.birth && !values.adoption) {
            throw new Error('알고 있는 날짜를 하나 이상 입력하세요.');
        }
        return events.sort((a, b) => a.date.localeCompare(b.date));
    }

    if (typeof module === 'object' && module.exports) {
        module.exports = { anniversaryPlan };
        return;
    }

    const form = document.querySelector('[data-anniversary-form]');
    const result = document.getElementById('annual-result');
    const heading = document.getElementById('annual-heading');
    const error = document.getElementById('annual-error');
    const body = document.getElementById('annual-rows');
    const today = form.dataset.today;
    const canDownload = Boolean(window.crypto?.randomUUID && window.URL?.createObjectURL);
    const labels = {
        'wedding-anniversary': years => '결혼 ' + years + '주년',
        'pet-birthday': years => years + '번째 생일',
        'pet-adoption': years => '입양 ' + years + '주년'
    };

    function reset() {
        result.hidden = true;
        body.replaceChildren();
        error.textContent = '';
    }

    function downloadButton(event, label) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = '저장';
        button.setAttribute('aria-label', label + ' 일정 파일 저장');
        button.disabled = !canDownload || event.date === '9999-12-31';
        let content;
        button.addEventListener('click', () => {
            let url;
            let anchor;
            try {
                if (!content) {
                    const dtstamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
                    content = window.AnniversaryCalendar.buildEvent({
                        kind: event.kind, date: event.date.replace(/-/g, ''), dtstamp, uid: window.crypto.randomUUID()
                    });
                }
                url = URL.createObjectURL(new Blob([content], {type: 'text/calendar;charset=utf-8'}));
                anchor = document.createElement('a');
                anchor.href = url;
                anchor.download = event.kind + '.ics';
                document.body.appendChild(anchor);
                anchor.click();
            } catch {
                error.textContent = '일정 파일을 만들 수 없습니다. 달력에서 날짜를 직접 추가하세요.';
            } finally {
                if (anchor) anchor.remove();
                if (url) setTimeout(() => URL.revokeObjectURL(url), 1000);
            }
        });
        return button;
    }

    form.addEventListener('input', reset);
    form.addEventListener('submit', event => {
        event.preventDefault();
        reset();
        try {
            const values = {};
            for (const input of form.querySelectorAll('[data-event]')) values[input.dataset.event] = input.value;
            const events = anniversaryPlan(values, today);
            const upcoming = events.find(item => item.days >= 0);
            heading.textContent = upcoming ? upcoming.date + ' (' + upcoming.weekday + ') · ' +
                events.filter(item => item.date === upcoming.date).map(item => labels[item.kind](item.years)).join(' · ') :
                '표시할 수 있는 다음 기념일이 없습니다.';
            for (const item of events) {
                const label = labels[item.kind](item.years);
                const row = body.insertRow();
                const header = document.createElement('th');
                header.scope = 'row';
                header.textContent = label;
                row.append(header);
                row.insertCell().textContent = item.date + ' (' + item.weekday + ')';
                row.insertCell().textContent = item.days < 0 ? '지남' : item.days === 0 ? '오늘' : item.days + '일 후';
                const cell = row.insertCell();
                if (item.days >= 0) cell.append(downloadButton(item, label));
            }
            result.hidden = false;
            heading.focus();
        } catch (issue) {
            error.textContent = issue.message;
            error.focus();
        }
    });
    form.querySelector('fieldset').disabled = false;
})(typeof module === 'object' && module.exports ? require('./date-rules.js') : window.AgeCalcDateRules);
