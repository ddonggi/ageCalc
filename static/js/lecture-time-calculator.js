'use strict';

function lectureSchedule(lengths, speed, breakMinutes, start) {
    // Each duration is minutes or minutes:seconds, as shown by lecture players.
    const entries = lengths.trim().split(/\s*[,\n]\s*/);
    if (!lengths.trim() || entries.some(entry => !/^\d{1,4}(?::[0-5]\d)?$/.test(entry))) {
        throw new Error('강의 길이를 쉼표나 줄바꿈으로 구분해 입력하세요. 50분 30초는 50:30으로 씁니다.');
    }
    let original = 0;
    for (const entry of entries) {
        const [minutes, seconds = 0] = entry.split(':').map(Number);
        const duration = minutes * 60 + seconds;
        if (duration === 0) throw new Error('각 강의의 길이는 1초 이상이어야 합니다.');
        original += duration;
    }
    if (!Number.isFinite(speed) || speed < 0.5 || speed > 3) {
        throw new Error('재생 속도는 0.5배에서 3배 사이로 선택하세요.');
    }
    if (!Number.isInteger(breakMinutes) || breakMinutes < 0 || breakMinutes > 1440) {
        throw new Error('강의 사이 휴식은 0~1440분 사이의 정수로 입력하세요.');
    }
    const playback = Math.ceil(original / speed);
    const breaks = (entries.length - 1) * breakMinutes * 60;
    const total = playback + breaks;
    let end = '';
    if (start) {
        if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start)) throw new Error('시작 시각을 확인하세요.');
        const [hour, minute] = start.split(':').map(Number);
        const finish = (hour * 60 + minute) * 60 + total;
        const days = Math.floor(finish / 86400);
        const clock = new Date((finish % 86400) * 1000).toISOString().slice(11, 19);
        const prefix = days === 0 ? '당일' : days === 1 ? '다음 날' : days + '일 후';
        end = prefix + ' ' + (clock.endsWith(':00') ? clock.slice(0, 5) : clock);
    }
    return {count: entries.length, playback, breaks, total, end};
}

function lectureDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds % 3600 / 60);
    const remainder = seconds % 60;
    return [hours && hours + '시간', minutes && minutes + '분', remainder && remainder + '초']
        .filter(Boolean).join(' ') || '0분';
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {lectureSchedule, lectureDuration};
}
if (typeof document !== 'undefined') {
    const form = document.getElementById('lecture-form');
    const lengths = document.getElementById('lecture-lengths');
    const rate = document.getElementById('lecture-speed');
    const pause = document.getElementById('lecture-break');
    const start = document.getElementById('lecture-start');
    const result = document.getElementById('lecture-result');
    const heading = document.getElementById('lecture-answer');
    const error = document.getElementById('lecture-error');

    form.querySelector('fieldset').disabled = false;
    form.addEventListener('input', () => {
        result.hidden = true;
        error.textContent = '';
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        result.hidden = true;
        error.textContent = '';
        try {
            const plan = lectureSchedule(lengths.value, Number(rate.value), pause.valueAsNumber, start.value);
            heading.textContent = '완강까지 ' + lectureDuration(plan.total);
            document.getElementById('lecture-summary').textContent =
                '강의 ' + plan.count + '개 재생 ' + lectureDuration(plan.playback)
                + ' · 사이 휴식 ' + (plan.count - 1) + '회 ' + lectureDuration(plan.breaks);
            document.getElementById('lecture-finish').textContent = plan.end ? '종료 예정 ' + plan.end : '';
            result.hidden = false;
            heading.focus();
        } catch (exception) {
            error.textContent = exception.message;
            lengths.focus();
        }
    });
}
