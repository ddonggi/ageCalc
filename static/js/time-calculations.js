(function (root, factory) {
    'use strict';
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.TimeCalculations = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    var MINUTES_PER_DAY = 24 * 60;

    function failure(field, code) { return { ok: false, field: field, code: code }; }
    function timeMinutes(value) {
        if (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
        return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
    }
    function integerUpTo(value, max) {
        if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
        var number = Number(value);
        return number <= max ? number : null;
    }
    function durationResult(gross, rest) {
        var net = gross - rest;
        return { ok: true, grossMinutes: gross, breakMinutes: rest, netMinutes: net, decimalHours: (net / 60).toFixed(2) };
    }
    function calculateDuration(input) {
        input = input || {};
        var start = timeMinutes(input.start);
        var end = timeMinutes(input.end);
        if (start === null) return failure('start', 'invalid_time');
        if (end === null) return failure('end', 'invalid_time');
        if (typeof input.nextDay !== 'boolean') return failure('nextDay', 'invalid_day');
        var rest = integerUpTo(input.breakMinutes, MINUTES_PER_DAY);
        if (rest === null) return failure('breakMinutes', 'invalid_break');
        var gross = end - start + (input.nextDay ? MINUTES_PER_DAY : 0);
        if (gross < 0) return failure('end', 'end_before_start');
        if (gross > MINUTES_PER_DAY) return failure('end', 'duration_too_long');
        if (rest > gross) return failure('breakMinutes', 'break_exceeds_duration');
        return durationResult(gross, rest);
    }
    function calculateClockOut(input) {
        input = input || {};
        var start = timeMinutes(input.start);
        if (start === null) return failure('start', 'invalid_time');
        var hours = integerUpTo(input.workHours, 24);
        if (hours === null) return failure('workHours', 'invalid_work_hours');
        var minutes = integerUpTo(input.workMinutes, 59);
        if (minutes === null) return failure('workMinutes', 'invalid_work_minutes');
        var rest = integerUpTo(input.breakMinutes, MINUTES_PER_DAY);
        if (rest === null) return failure('breakMinutes', 'invalid_break');

        var gross = hours * 60 + minutes + rest;
        if (gross > MINUTES_PER_DAY) return failure('workHours', 'duration_too_long');
        var end = start + gross;
        var clock = end % MINUTES_PER_DAY;
        var result = durationResult(gross, rest);
        result.endTime = String(Math.floor(clock / 60)).padStart(2, '0') + ':' + String(clock % 60).padStart(2, '0');
        result.nextDay = end >= MINUTES_PER_DAY;
        return result;
    }
    return Object.freeze({ calculateDuration: calculateDuration, calculateClockOut: calculateClockOut });
}));
