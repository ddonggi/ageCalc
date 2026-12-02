(() => {
    'use strict';

    const form = document.querySelector('#catalog-calculation');
    const calculate = globalThis.AgeCalc100?.[form.dataset.calculation];
    const error = form.querySelector('[data-calculation-error]');
    if (!calculate) {
        error.textContent = form.dataset.invalid;
        return;
    }

    const fields = [...form.querySelectorAll('[data-calculation-field]')];
    const results = document.querySelector('[data-calculation-results]');
    const outputs = [...results.querySelectorAll('[data-result]')];
    const hint = document.querySelector('[data-result-hint]');
    const schedule = document.querySelector('[data-schedule]');
    const number = new Intl.NumberFormat(form.dataset.locale, {maximumFractionDigits: 8});
    const scientific = new Intl.NumberFormat(form.dataset.locale, {
        notation: 'scientific',
        maximumSignificantDigits: 8,
    });

    function format(value) {
        if (typeof value !== 'number') return String(value);
        if (value !== 0 && Math.abs(value) < 1e-8) return scientific.format(value);
        return number.format(value);
    }

    let activeCalculation;

    function clear() {
        activeCalculation?.abort();
        activeCalculation = undefined;
        form.removeAttribute('aria-busy');
        results.hidden = true;
        hint.hidden = false;
        error.textContent = '';
        form.dispatchEvent(new Event('catalog-clear'));
        if (schedule) {
            schedule.hidden = true;
            schedule.open = false;
            schedule.querySelector('tbody').replaceChildren();
        }
    }

    form.addEventListener('reset', clear);
    form.addEventListener('input', clear);
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clear();
        const values = Object.fromEntries(fields.map(field => [field.dataset.calculationField, field.value]));
        const request = new AbortController();
        activeCalculation = request;
        try {
            const answerOrPromise = calculate(values, form.dataset.locale, {
                signal: request.signal,
                workerUrl: form.dataset.regexWorker,
            });
            let answer = answerOrPromise;
            if (typeof answerOrPromise?.then === 'function') {
                form.setAttribute('aria-busy', 'true');
                answer = await answerOrPromise;
            }
            if (request.signal.aborted) return;
            form.removeAttribute('aria-busy');
            const visibleOutputs = outputs.filter(output => answer[output.dataset.result] != null);
            if (!visibleOutputs.length || visibleOutputs.some(output => {
                const value = answer[output.dataset.result];
                return typeof value === 'number' && !Number.isFinite(value);
            })) {
                throw new RangeError();
            }
            for (const output of outputs) {
                const value = answer[output.dataset.result];
                output.parentElement.hidden = value == null;
                output.textContent = value == null ? '' : [format(value), output.dataset.unit].filter(Boolean).join(' ');
            }
            if (schedule && Array.isArray(answer[schedule.dataset.schedule])) {
                const rows = document.createDocumentFragment();
                for (const row of answer[schedule.dataset.schedule]) {
                    const tr = document.createElement('tr');
                    for (const value of row) {
                        const cell = tr.insertCell();
                        if (value != null) cell.textContent = format(value);
                    }
                    rows.append(tr);
                }
                schedule.querySelector('tbody').append(rows);
                schedule.hidden = false;
            }
            hint.hidden = true;
            results.hidden = false;
            if (answer.graphic || answer.clock) {
                form.dispatchEvent(new CustomEvent('catalog-result', {detail: answer}));
            }
        } catch (exception) {
            if (request.signal.aborted) return;
            form.removeAttribute('aria-busy');
            const message = /^ko(?:-|$)/.test(form.dataset.locale) && exception instanceof RangeError && exception.message;
            error.textContent = message || form.dataset.invalid;
        }
    });
    form.querySelector('button[type=submit]').disabled = false;
})();
