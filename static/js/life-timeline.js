(function (root) {
    'use strict';

    const ZODIAC = ['원숭이', '닭', '개', '돼지', '쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양'];
    const TEN_THOUSAND_DAYS = 10_000;
    const dateRules = root.AgeCalcDateRules || (typeof module !== 'undefined' && module.exports && require('./date-rules.js'));

    function parseIso(value) {
        const parsed = dateRules.parseIsoDate(value);
        if (parsed.getUTCFullYear() === 0) throw new Error('invalid date');
        return parsed;
    }

    function iso(date) {
        return date.toISOString().slice(0, 10);
    }

    function nextExactBirthday(birth, asOf) {
        let year = asOf.getUTCFullYear();
        while (true) {
            const candidate = new Date(asOf);
            candidate.setUTCFullYear(year, birth.getUTCMonth(), birth.getUTCDate());
            const isExact = candidate.getUTCMonth() === birth.getUTCMonth() && candidate.getUTCDate() === birth.getUTCDate();
            if (isExact && candidate >= asOf) return candidate;
            year += 1;
        }
    }

    function constellation(month, day) {
        const value = month * 100 + day;
        if (value >= 1222 || value <= 119) return '염소자리';
        const boundaries = [
            [120, '물병자리'], [219, '물고기자리'], [321, '양자리'],
            [420, '황소자리'], [521, '쌍둥이자리'], [622, '게자리'],
            [723, '사자자리'], [823, '처녀자리'], [923, '천칭자리'],
            [1023, '전갈자리'], [1123, '사수자리']
        ];
        let label = '염소자리';
        boundaries.forEach(([boundary, name]) => {
            if (value >= boundary) label = name;
        });
        return label;
    }

    function buildLifeTimeline(birthIso, asOfIso) {
        const birth = parseIso(birthIso);
        const asOf = parseIso(asOfIso);
        if (birth > asOf) throw new Error('future date');

        const year = asOf.getUTCFullYear();
        const birthYear = birth.getUTCFullYear();
        const birthdayThisYear = new Date(asOf);
        birthdayThisYear.setUTCFullYear(year, birth.getUTCMonth(), birth.getUTCDate());
        const nextBirthday = nextExactBirthday(birth, asOf);
        const dayMs = 24 * 60 * 60 * 1000;

        return {
            fullAge: year - birthYear - (asOf < birthdayThisYear ? 1 : 0),
            yearAge: year - birthYear,
            daysLived: Math.round((asOf - birth) / dayMs),
            tenThousandDay: iso(dateRules.addUtcDays(birth, TEN_THOUSAND_DAYS)),
            nextBirthday: iso(nextBirthday),
            daysUntilBirthday: Math.round((nextBirthday - asOf) / dayMs),
            zodiac: ZODIAC[birthYear % 12],
            constellation: constellation(birth.getUTCMonth() + 1, birth.getUTCDate())
        };
    }

    function formatKoreanDate(value) {
        const parsed = parseIso(value);
        return `${parsed.getUTCFullYear()}년 ${parsed.getUTCMonth() + 1}월 ${parsed.getUTCDate()}일`;
    }

    function renderResult(slots, timeline) {
        const birthdayIsToday = timeline.daysUntilBirthday === 0;
        const daysUntilTenThousand = TEN_THOUSAND_DAYS - timeline.daysLived;
        let tenThousandStatus = '이미 지났습니다.';
        if (daysUntilTenThousand > 0) {
            tenThousandStatus = `${daysUntilTenThousand.toLocaleString('ko-KR')}일 남았습니다.`;
        } else if (daysUntilTenThousand === 0) {
            tenThousandStatus = '오늘입니다.';
        }
        const values = {
            fullAge: `만 ${timeline.fullAge}세`,
            yearAge: `출생연도 기준 연 나이는 ${timeline.yearAge}세입니다.`,
            daysLived: `${timeline.daysLived.toLocaleString('ko-KR')}일`,
            tenThousandDay: formatKoreanDate(timeline.tenThousandDay),
            tenThousandStatus,
            birthdayDday: birthdayIsToday ? '오늘' : `D-${timeline.daysUntilBirthday}`,
            nextBirthday: formatKoreanDate(timeline.nextBirthday),
            birthdayMessage: birthdayIsToday ? '오늘이 생일입니다.' : `다음 생일까지 ${timeline.daysUntilBirthday}일 남았습니다.`,
            birthProfile: `${timeline.zodiac}띠 · ${timeline.constellation}`
        };
        slots.forEach(slot => { slot.textContent = values[slot.dataset.timelineValue]; });
    }

    function bindPage() {
        const form = document.getElementById('life-timeline-form');
        if (!form || !dateRules) return;
        const input = document.getElementById('life-birth-date');
        const error = document.getElementById('life-timeline-error');
        const result = document.getElementById('life-timeline-result');
        const submit = form.querySelector('button[type="submit"]');
        const slots = result.querySelectorAll('[data-timeline-value]');
        const asOf = form.dataset.today;

        function clearResult() {
            result.hidden = true;
            slots.forEach(slot => { slot.textContent = ''; });
            document.dispatchEvent(new Event('agecalc:result-cleared'));
        }

        function clearError() {
            error.textContent = '';
            input.classList.remove('error');
            input.removeAttribute('aria-invalid');
        }

        input.addEventListener('input', () => {
            input.value = dateRules.formatDateDigits(input.value);
            clearError();
            clearResult();
        });
        form.addEventListener('reset', () => {
            clearError();
            clearResult();
        });
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            let timeline;
            try {
                const birthDate = dateRules.parseBirthDateDigits(input.value, asOf);
                timeline = buildLifeTimeline(iso(birthDate), asOf);
            } catch (exception) {
                clearResult();
                error.textContent = exception.message.includes('future')
                    ? '미래 날짜는 입력할 수 없습니다.'
                    : '존재하는 생년월일 8자리를 입력해 주세요.';
                input.classList.add('error');
                input.setAttribute('aria-invalid', 'true');
                input.focus();
                return;
            }
            clearError();
            renderResult(slots, timeline);
            result.hidden = false;
            document.dispatchEvent(new Event('agecalc:result-completed'));
        });
        input.disabled = false;
        submit.disabled = false;
    }

    if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', bindPage);
    if (typeof module !== 'undefined' && module.exports) module.exports = { buildLifeTimeline };
}(typeof window !== 'undefined' ? window : globalThis));
