(function () {
    'use strict';
    var form = document.getElementById('time-duration-form');
    var engine = window.TimeCalculations;
    var copyNode = document.getElementById('time-copy');
    if (!form || !engine || typeof engine.calculateClockOut !== 'function' || !copyNode) return;
    var copy;
    try {
        copy = JSON.parse(copyNode.textContent);
    } catch (error) {
        return;
    }
    if (!copy || typeof copy.duration_format !== 'string' || typeof copy.decimal_format !== 'string') return;
    var mode = document.getElementById('time-mode');
    var durationFields = document.getElementById('time-duration-fields');
    var clockOutFields = document.getElementById('time-clock-out-fields');
    var start = document.getElementById('start-time');
    var end = document.getElementById('end-time');
    var nextDay = document.getElementById('next-day');
    var workHours = document.getElementById('work-hours');
    var workMinutes = document.getElementById('work-minutes');
    var rest = document.getElementById('break-minutes');
    var error = document.getElementById('time-error');
    var result = document.getElementById('time-result');
    var values = document.getElementById('time-result-values');
    var fields = { start: start, end: end, nextDay: nextDay, workHours: workHours, workMinutes: workMinutes, breakMinutes: rest };
    var decimalFormat = new Intl.NumberFormat(document.documentElement.lang, {
        minimumFractionDigits: 2, maximumFractionDigits: 2
    });
    var calculatedInput = null;
    function isClockOut() { return mode.value === 'clock_out'; }
    function currentInput() {
        return [mode.value, start.value, end.value, nextDay.checked, workHours.value, workMinutes.value, rest.value].join('|');
    }
    function syncMode() {
        var isReverse = isClockOut();
        durationFields.disabled = durationFields.hidden = isReverse;
        clockOutFields.disabled = clockOutFields.hidden = !isReverse;
    }
    function clearState() {
        calculatedInput = null;
        error.textContent = '';
        document.dispatchEvent(new Event('agecalc:result-cleared'));
        result.hidden = true;
        values.replaceChildren();
        Object.keys(fields).forEach(function (key) { fields[key].removeAttribute('aria-invalid'); });
    }
    function duration(minutes) {
        return copy.duration_format.replace('{hours}', Math.floor(minutes / 60))
            .replace('{minutes}', minutes % 60).replace('{total}', minutes);
    }
    function row(label, value) {
        var wrapper = document.createElement('div');
        wrapper.className = 'global-result-row';
        var term = document.createElement('dt');
        term.textContent = label;
        var description = document.createElement('dd');
        description.textContent = value;
        wrapper.append(term, description);
        values.appendChild(wrapper);
    }
    function focusInView(element) {
        // Native focus scrolling can place a field behind the fixed header.
        element.focus({ preventScroll: true });
        element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    }
    function calculate() {
        clearState();
        var calculation = isClockOut()
            ? engine.calculateClockOut({
                start: start.value, workHours: workHours.value, workMinutes: workMinutes.value, breakMinutes: rest.value
            })
            : engine.calculateDuration({
                start: start.value, end: end.value, nextDay: nextDay.checked, breakMinutes: rest.value
            });
        if (!calculation.ok) {
            error.textContent = copy[calculation.code];
            fields[calculation.field].setAttribute('aria-invalid', 'true');
            focusInView(fields[calculation.field]);
            return;
        }
        if (isClockOut()) {
            row(copy.clock_out, calculation.endTime + ' · ' + (calculation.nextDay ? copy.next_day_result : copy.same_day));
        }
        row(copy.net, duration(calculation.netMinutes));
        row(copy.gross, duration(calculation.grossMinutes));
        row(copy.rest_result, duration(calculation.breakMinutes));
        row(copy.decimal, copy.decimal_format.replace('{decimal}', decimalFormat.format(calculation.decimalHours)));
        calculatedInput = currentInput();
        result.hidden = false;
        document.dispatchEvent(new Event('agecalc:result-completed'));
        focusInView(document.getElementById('time-result-title'));
    }
    function resetValues() {
        form.reset();
        mode.value = 'duration';
        start.value = '';
        end.value = '';
        nextDay.checked = false;
        workHours.value = '';
        workMinutes.value = '0';
        rest.value = '0';
        syncMode();
        clearState();
    }
    function reset() {
        resetValues();
        focusInView(start);
    }
    form.addEventListener('submit', function (event) { event.preventDefault(); });
    form.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' && !event.isComposing && event.target.tagName === 'INPUT') {
            event.preventDefault();
            calculate();
        }
    });
    function inputChanged() {
        if (calculatedInput !== null && calculatedInput === currentInput()) return;
        clearState();
    }
    form.addEventListener('input', inputChanged);
    form.addEventListener('change', inputChanged);
    mode.addEventListener('change', syncMode);
    document.getElementById('calculate-time').addEventListener('click', calculate);
    document.getElementById('reset-time').addEventListener('click', reset);
    document.getElementById('time-inputs').disabled = false;
    document.getElementById('time-unavailable').hidden = true;
    resetValues();
    window.addEventListener('pageshow', function (event) { if (event.persisted) reset(); });
}());
