(() => {
    'use strict';

    function birthYears(value, year) {
        if (!/^(0|[1-9][0-9]?|100)$/.test(value)) return null;
        const annual = year - Number(value);
        return { annual, reached: annual, upcoming: annual - 1 };
    }

    if (typeof module !== 'undefined') module.exports = { birthYears };
    if (typeof document === 'undefined') return;

    const fields = document.querySelector('[data-year-lookup]');
    if (fields) {
        const select = fields.querySelector('select');
        const input = fields.querySelector('input');
        const toggle = fields.querySelector('button');
        const years = Array.from(select.options, option => option.value).filter(Boolean);

        function validateYear() {
            const invalid = input.value && !years.includes(input.value);
            input.setCustomValidity(invalid
                ? years[years.length - 1] + '년부터 ' + years[0] + '년까지 네 자리로 입력하세요.'
                : '');
        }

        function switchMode(direct) {
            select.hidden = select.disabled = direct;
            input.hidden = input.disabled = !direct;
            toggle.textContent = direct ? '목록 선택' : '직접 입력';
        }

        input.addEventListener('input', validateYear);
        toggle.addEventListener('click', () => {
            const direct = input.disabled;
            if (direct) input.value = select.value;
            else if (years.includes(input.value) || !input.value) select.value = input.value;
            switchMode(direct);
            validateYear();
            (direct ? input : select).focus();
            if (direct) input.select();
        });
        window.addEventListener('pageshow', () => {
            switchMode(!input.hidden);
            validateYear();
        });
        toggle.hidden = false;
    }

    const inverse = document.querySelector('.age-lookup');
    if (!inverse) return;
    const input = inverse.querySelector('input');
    const result = inverse.querySelector('[role="status"]');
    const year = Number(inverse.dataset.referenceYear);
    input.addEventListener('input', () => {
        result.textContent = '';
        input.setCustomValidity(input.value && !birthYears(input.value, year)
            ? '0부터 100까지 정수로 입력하세요.' : '');
    });
    inverse.querySelector('form').addEventListener('submit', event => {
        event.preventDefault();
        const years = birthYears(input.value, year);
        if (!years) return;
        result.textContent = [
            '연나이 ' + input.value + '세 · ' + years.annual + '년생',
            '만 ' + input.value + '세, 생일 전 · ' + years.upcoming + '년생',
            '만 ' + input.value + '세, 생일 당일과 이후 · ' + years.reached + '년생',
        ].join('\n');
    });
    inverse.hidden = false;
})();
