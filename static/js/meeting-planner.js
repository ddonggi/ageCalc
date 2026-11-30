(function (worldTime) {
    'use strict';

    const cities = new Map([
        ['Asia/Seoul', '서울'], ['Asia/Tokyo', '도쿄'], ['Asia/Shanghai', '상하이'],
        ['Asia/Kolkata', '콜카타'], ['Europe/London', '런던'], ['America/New_York', '뉴욕'], ['UTC', 'UTC']
    ]);
    const step = 15;

    function clockMinutes(value) {
        if (!/^(?:[01]\d|2[0-3]):(?:00|15|30|45)$/.test(value)) {
            throw new Error('참가 가능 시각은 00분, 15분, 30분, 45분 중에서 선택해 주세요.');
        }
        const [hour, minute] = value.split(':').map(Number);
        return hour * 60 + minute;
    }

    function inWindow(minute, window) {
        if (window.start < window.end) return minute >= window.start && minute < window.end;
        return minute >= window.start || minute < window.end;
    }

    function plan(date, participants, duration) {
        if (![15, 30, 45, 60, 90, 120].includes(duration)) throw new Error('회의 길이를 선택해 주세요.');
        if (participants.length < 2 || participants.length > 3) throw new Error('두 곳 또는 세 곳을 선택해 주세요.');
        const windows = participants.map(({zone, start, end}) => {
            if (!cities.has(zone)) throw new Error('도시를 선택해 주세요.');
            if (start === end) throw new Error('참가 가능 시작과 종료 시각을 다르게 입력해 주세요.');
            return {zone, start: clockMinutes(start), end: clockMinutes(end)};
        });
        if (new Set(windows.map(w => w.zone)).size !== windows.length) {
            throw new Error('각 참가 지역에 서로 다른 도시를 선택해 주세요.');
        }

        if (typeof Intl === 'undefined' || typeof Intl.DateTimeFormat !== 'function') {
            throw new Error('이 브라우저에는 회의 시간을 계산할 시간대 자료가 없습니다.');
        }
        // The converter resolves the same seven zones for each instant. Reuse its formatters within this search.
        const formats = new Map();
        function CachedFormat(locale, options) {
            if (!formats.has(options.timeZone)) formats.set(options.timeZone, new Intl.DateTimeFormat(locale, options));
            return formats.get(options.timeZone);
        }
        CachedFormat.prototype = Intl.DateTimeFormat.prototype;
        const frames = [];
        const free = [];
        for (let tick = 0; tick <= 1440; tick += step) {
            // End-of-day Seoul is 15:00 UTC on the query date, including 2030-12-31.
            const value = tick === 1440 ? 900 : tick;
            const time = [Math.floor(value / 60), value % 60].map(v => String(v).padStart(2, '0')).join(':');
            const conversion = worldTime.calculate({date, time, sourceOffsetMinutes: tick === 1440 ? 0 : 540}, {DateTimeFormat: CachedFormat});
            if (!conversion.ok) throw new Error('조회 날짜는 2020년부터 2030년까지 선택해 주세요.');
            const local = windows.map(w => conversion.rows.find(row => row.zone === w.zone));
            if (conversion.seoulMismatch || local.some(row => row.status !== 'ok')) {
                throw new Error('선택한 도시에 대한 시간대 자료를 확인할 수 없습니다. 다른 브라우저에서 시도해 주세요.');
            }
            frames.push(local);
            free.push(local.every((row, i) => inWindow(clockMinutes(row.time), windows[i])));
        }
        const slots = [];
        const length = duration / step;
        for (let first = 0; first + length < frames.length; first++) {
            if (free.slice(first, first + length).every(Boolean)) {
                slots.push({start: frames[first], end: frames[first + length]});
            }
        }
        return slots;
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = {plan};
        return;
    }

    const form = document.getElementById('meeting-form');
    const result = document.getElementById('meeting-result');
    const summary = document.getElementById('meeting-summary');
    const error = document.getElementById('meeting-error');
    const thirdCity = document.getElementById('meeting-zone-3');

    function updateThirdCity() {
        document.getElementById('meeting-third-window').disabled = !thirdCity.value;
    }

    function stamp(row) {
        const sign = row.offsetMinutes < 0 ? '−' : '+';
        const minutes = Math.abs(row.offsetMinutes);
        const offset = Math.floor(minutes / 60) + (minutes % 60 ? ':30' : '');
        return row.date + ' ' + row.time + ' (UTC' + sign + offset + ')';
    }

    form.addEventListener('input', () => {
        result.hidden = true;
        error.textContent = '';
        updateThirdCity();
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        result.hidden = true;
        error.textContent = '';
        const participants = [1, 2, 3].map(n => ({
            zone: document.getElementById('meeting-zone-' + n).value,
            start: document.getElementById('meeting-start-' + n).value,
            end: document.getElementById('meeting-end-' + n).value
        })).filter(p => p.zone);
        try {
            const slots = plan(document.getElementById('meeting-date').value, participants, Number(document.getElementById('meeting-duration').value));
            const table = document.getElementById('meeting-table');
            const headers = document.getElementById('meeting-columns');
            headers.replaceChildren();
            for (const p of participants) {
                const th = document.createElement('th');
                th.scope = 'col';
                th.textContent = cities.get(p.zone);
                headers.append(th);
            }
            const body = table.tBodies[0];
            body.replaceChildren();
            for (const slot of slots) {
                const row = body.insertRow();
                slot.start.forEach((start, i) => {
                    const end = slot.end[i];
                    const endLabel = start.date === end.date && start.offsetMinutes === end.offsetMinutes ? end.time : stamp(end);
                    row.insertCell().textContent = stamp(start) + ' ~ ' + endLabel;
                });
            }
            table.hidden = slots.length === 0;
            summary.textContent = slots.length ? '가능한 회의 시작 시각 ' + slots.length + '개' : '함께 가능한 시간이 없습니다. 참가 가능 시간이나 회의 길이를 바꿔 보세요.';
            result.hidden = false;
            summary.focus();
        } catch (issue) {
            error.textContent = issue.message;
            error.focus();
        }
    });
    document.getElementById('meeting-inputs').disabled = false;
    updateThirdCity();
})(typeof module !== 'undefined' && module.exports ? require('./world-time-calculations.js') : window.WorldTimeCalculations);
