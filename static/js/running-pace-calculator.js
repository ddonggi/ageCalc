'use strict';

function pacePlan(distanceText, durationText) {
    const distance = String(distanceText).trim();
    if (!/^\d{1,3}(?:\.\d{1,4})?$/.test(distance) || Number(distance) < 0.001 || Number(distance) > 200) {
        throw new Error('거리는 0.001~200km 사이에서 소수점 넷째 자리까지 입력해 주세요.');
    }
    const duration = String(durationText).trim();
    if (!/^(?:\d{1,4}:[0-5]\d|\d{1,3}:[0-5]\d:[0-5]\d)$/.test(duration)) {
        throw new Error('완주 시간은 분:초 또는 시간:분:초 형식으로 입력해 주세요.');
    }
    const seconds = duration.split(':').reduce((total, part) => total * 60 + Number(part), 0);
    if (!seconds) throw new Error('목표 시간은 1초 이상이어야 합니다.');

    // One unit is 0.1 m, keeping the final fractional km and the row count exact.
    const unitsPerKm = 10000;
    const units = Math.round(Number(distance) * unitsPerKm);
    const rows = [];
    let previous = 0;
    for (let km = 1; km <= Math.ceil(units / unitsPerKm); km++) {
        const point = Math.min(km * unitsPerKm, units);
        const elapsed = Math.round(seconds * point / units);
        rows.push({distance: point / unitsPerKm, split: elapsed - previous, elapsed});
        previous = elapsed;
    }
    const millimetersPerMile = 1_609_344;
    const distanceMillimeters = units * 100;
    return {
        pace: Math.round(seconds * unitsPerKm / units),
        pacePerMile: Math.round(seconds * millimetersPerMile / distanceMillimeters),
        rows,
    };
}

function elapsedClock(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    return (hours ? hours + ':' + String(minutes).padStart(2, '0') : minutes) + ':' + String(seconds % 60).padStart(2, '0');
}

if (typeof module !== 'undefined' && module.exports) module.exports = {pacePlan, elapsedClock};

if (typeof document !== 'undefined') {
    const form = document.getElementById('pace-form');
    const result = document.getElementById('pace-result');
    const error = document.getElementById('pace-error');
    const answer = document.getElementById('pace-answer');
    const mileTime = document.getElementById('pace-mile-time');
    const body = document.getElementById('pace-rows');
    form.addEventListener('input', () => {
        result.hidden = true;
        error.textContent = '';
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        result.hidden = true;
        error.textContent = '';
        try {
            const {pace, pacePerMile, rows} = pacePlan(document.getElementById('pace-distance').value, document.getElementById('pace-time').value);
            answer.textContent = '평균 페이스 · 1km당 ' + Math.floor(pace / 60) + '분 ' + pace % 60 + '초';
            const mileHours = Math.floor(pacePerMile / 3600);
            const mileMinutes = Math.floor(pacePerMile / 60) % 60;
            mileTime.textContent = (mileHours ? mileHours + '시간 ' : '') + mileMinutes + '분 ' + pacePerMile % 60 + '초';
            body.replaceChildren();
            for (const row of rows) {
                const tr = body.insertRow();
                const heading = document.createElement('th');
                heading.scope = 'row';
                heading.textContent = row.distance + 'km';
                tr.append(heading);
                tr.insertCell().textContent = elapsedClock(row.split);
                tr.insertCell().textContent = elapsedClock(row.elapsed);
            }
            result.hidden = false;
            answer.focus();
        } catch (issue) {
            error.textContent = issue.message;
            error.focus();
        }
    });
    form.querySelector('fieldset').disabled = false;
}
