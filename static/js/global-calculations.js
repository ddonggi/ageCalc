/* Calendar values only. No locale, DOM, storage, network or translated strings. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory(require('./date-rules.js'));
    } else {
        root.AgeCalcGlobalRules = factory(root.AgeCalcDateRules);
    }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (rules) {
    'use strict';
    const DAY = 86400000;

    function date(value) {
        try {
            const parsed = rules.parseIsoDate(value);
            if (parsed.getUTCFullYear() < 1) throw new Error();
            return parsed;
        } catch (_) {
            throw new Error('invalid_date');
        }
    }

    function iso(value) {
        if (!(value instanceof Date) || !Number.isFinite(value.getTime())) throw new Error('date_range');
        const year = value.getUTCFullYear();
        if (year < 1 || year > 9999) throw new Error('date_range');
        return `${String(year).padStart(4, '0')}-${String(value.getUTCMonth() + 1).padStart(2, '0')}-${String(value.getUTCDate()).padStart(2, '0')}`;
    }

    function utc(year, month, day) {
        const value = new Date(0);
        value.setUTCHours(0, 0, 0, 0);
        value.setUTCFullYear(year, month, day);
        return value;
    }

    function isoParts(year, month, day) {
        if (!/^\d{4}$/.test(String(year)) || !/^\d{1,2}$/.test(String(month)) || !/^\d{1,2}$/.test(String(day))) {
            throw new Error('invalid_date');
        }
        const value = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return iso(date(value));
    }

    function today() {
        const now = new Date();
        return iso(utc(now.getFullYear(), now.getMonth(), now.getDate()));
    }

    function daysBetween(start, end) {
        return (date(end) - date(start)) / DAY;
    }

    function dateRange(start, end, includeEnd = false) {
        const difference = daysBetween(start, end);
        if (difference < 0) throw new Error('end_before_start');
        const days = difference + (includeEnd ? 1 : 0);
        return {days, weeks: Math.floor(days / 7), remainingDays: days % 7};
    }

    function weekdayRange(start, end, includeEnd = false) {
        const {days, weeks, remainingDays} = dateRange(start, end, includeEnd);
        const firstWeekday = date(start).getUTCDay();
        let weekdays = weeks * 5;
        // Full weeks contribute five weekdays; only zero to six days remain.
        for (let offset = 0; offset < remainingDays; offset += 1) {
            const weekday = (firstWeekday + offset) % 7;
            if (weekday !== 0 && weekday !== 6) weekdays += 1;
        }
        return {weekdays, weekendDays: days - weekdays};
    }

    function weekdayHolidays2027(holidays) {
        if (!Array.isArray(holidays) || !holidays.length || holidays.length > 366) {
            throw new Error('invalid_holidays');
        }
        const seen = new Set();
        const weekdays = [];
        for (const row of holidays) {
            let parsed;
            try { parsed = date(row?.date); } catch (_) { throw new Error('invalid_holidays'); }
            if (parsed.getUTCFullYear() !== 2027 || seen.has(row.date) ||
                typeof row.label !== 'string' || !row.label.trim() || row.label.length > 200 ||
                !['national', 'substitute'].includes(row.type)) throw new Error('invalid_holidays');
            seen.add(row.date);
            if (parsed.getUTCDay() !== 0 && parsed.getUTCDay() !== 6) {
                weekdays.push({date: row.date, label: row.label});
            }
        }
        return weekdays;
    }

    function holidayRange2027(start, end, includeEnd = false, holidays) {
        const {weekdays, weekendDays} = weekdayRange(start, end, includeEnd);
        if (date(start).getUTCFullYear() !== 2027 || date(end).getUTCFullYear() !== 2027) {
            throw new Error('unsupported_year');
        }
        const excludedHolidays = weekdayHolidays2027(holidays)
            .filter(row => row.date >= start && (includeEnd ? row.date <= end : row.date < end));
        excludedHolidays.sort((a, b) => a.date.localeCompare(b.date));
        return {referenceDays: weekdays - excludedHolidays.length, weekendDays,
            holidayDays: excludedHolidays.length, excludedHolidays};
    }

    function holidayShift2027(start, operation, amount, holidays) {
        let shifted = date(start);
        validateShift(operation, amount);
        if (shifted.getUTCFullYear() !== 2027) throw new Error('unsupported_year');
        if (amount === 0) return {date: start, days: 0};
        const direction = operation === 'subtract' ? -1 : 1;
        const limit = date(direction > 0 ? '2027-12-31' : '2027-01-01');
        if (amount > Math.abs(limit - shifted) / DAY) throw new Error('unsupported_year');

        const excluded = new Set(weekdayHolidays2027(holidays).map(row => row.date));
        let remaining = amount;
        while (remaining > 0) {
            shifted = rules.addUtcDays(shifted, direction);
            if (shifted.getUTCFullYear() !== 2027) throw new Error('unsupported_year');
            const weekday = shifted.getUTCDay();
            if (weekday >= 1 && weekday <= 5 && !excluded.has(iso(shifted))) remaining -= 1;
        }
        const shiftedIso = iso(shifted);
        return {date: shiftedIso, days: daysBetween(start, shiftedIso)};
    }

    function shiftWeekdays(origin, days) {
        if (days === 0) return origin;
        const direction = Math.sign(days);
        let remaining = Math.abs(days);
        const limit = date(direction > 0 ? '9999-12-31' : '0001-01-01');
        if (remaining > Math.abs(limit - origin) / DAY) throw new Error('date_range');

        // Each full week has five weekdays. Leave at least one to find the actual weekday,
        // even if the origin (and the whole-week jump) falls on a weekend.
        const weeks = Math.floor((remaining - 1) / 5);
        let shifted = rules.addUtcDays(origin, direction * weeks * 7);
        remaining -= weeks * 5;
        while (remaining > 0) {
            shifted = rules.addUtcDays(shifted, direction);
            const weekday = shifted.getUTCDay();
            if (weekday >= 1 && weekday <= 5) remaining -= 1;
        }
        return shifted;
    }

    function validateShift(operation, amount) {
        if (!['add', 'subtract'].includes(operation)) throw new Error('invalid_operation');
        if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount < 0) throw new Error('invalid_amount');
    }

    function dateShift(start, operation, amount, unit) {
        const origin = date(start);
        validateShift(operation, amount);
        const count = amount;
        if (!['day', 'week', 'month', 'year', 'weekday'].includes(unit)) throw new Error('invalid_unit');
        const signed = operation === 'subtract' ? -count : count;
        let shifted;
        if (unit === 'weekday') {
            shifted = shiftWeekdays(origin, signed);
        } else if (unit === 'day' || unit === 'week') {
            shifted = rules.addUtcDays(origin, signed * (unit === 'week' ? 7 : 1));
        } else {
            const months = signed * (unit === 'year' ? 12 : 1);
            const first = utc(origin.getUTCFullYear(), origin.getUTCMonth() + months, 1);
            const lastDay = utc(first.getUTCFullYear(), first.getUTCMonth() + 1, 0).getUTCDate();
            shifted = utc(first.getUTCFullYear(), first.getUTCMonth(), Math.min(origin.getUTCDate(), lastDay));
        }
        const shiftedIso = iso(shifted);
        return {date: shiftedIso, days: daysBetween(start, shiftedIso)};
    }

    function calendarInfo(value) {
        const target = date(value);
        const year = target.getUTCFullYear();
        const yearDays = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365;
        const elapsedDays = (target - utc(year, 0, 1)) / DAY;
        // Each ISO week belongs to the calendar year containing its Thursday.
        const thursday = utc(year, target.getUTCMonth(), target.getUTCDate() + 4 - (target.getUTCDay() || 7));
        const isoYear = thursday.getUTCFullYear();
        const isoWeek = Math.floor((thursday - utc(isoYear, 0, 1)) / DAY / 7) + 1;
        return {isoYear, isoWeek, elapsedDays, yearDays, yearProgress: elapsedDays / yearDays};
    }

    function monthlyAnchor(birth, months) {
        const first = utc(birth.getUTCFullYear(), birth.getUTCMonth() + months, 1);
        const lastDay = utc(first.getUTCFullYear(), first.getUTCMonth() + 1, 0).getUTCDate();
        return utc(first.getUTCFullYear(), first.getUTCMonth(), Math.min(birth.getUTCDate(), lastDay));
    }

    function completedMonths(birth, reference) {
        const b = date(birth);
        const r = date(reference);
        if (b > r) throw new Error('reference_before_birth');
        // The legacy helper uses Date.UTC (which maps years 0–99 to 1900–1999).
        // Translate very early dates by a full Gregorian cycle without changing it.
        if (r.getUTCFullYear() <= 100) {
            return rules.calculateCompletedMonths(
                iso(utc(b.getUTCFullYear() + 400, b.getUTCMonth(), b.getUTCDate())),
                iso(utc(r.getUTCFullYear() + 400, r.getUTCMonth(), r.getUTCDate())));
        }
        return rules.calculateCompletedMonths(birth, reference);
    }

    function duration(birth, reference) {
        const b = date(birth);
        const r = date(reference);
        if (b > r) throw new Error('reference_before_birth');
        const years = rules.calculateManAge(birth, reference);
        for (let months = 11; months >= 0; months -= 1) {
            // Whole years retain the existing March 1 leap-birthday convention.
            const anchor = months === 0
                ? utc(b.getUTCFullYear() + years, b.getUTCMonth(), b.getUTCDate())
                : monthlyAnchor(b, years * 12 + months);
            if (anchor <= r) return {years, months, days: (r - anchor) / DAY};
        }
        throw new Error('invalid_date');
    }

    function birthday(month, day, reference) {
        date(isoParts('2000', String(month), String(day)));
        const r = date(reference);
        for (let year = r.getUTCFullYear(); year <= 9999; year += 1) {
            const candidate = utc(year, Number(month) - 1, Number(day));
            if (candidate.getUTCMonth() + 1 === Number(month) && candidate.getUTCDate() === Number(day) && candidate >= r) {
                return {nextDate: iso(candidate), days: (candidate - r) / DAY};
            }
        }
        throw new Error('date_range');
    }

    function age(birth, reference) {
        const b = date(birth);
        const elapsed = duration(birth, reference);
        let next;
        try {
            next = birthday(b.getUTCMonth() + 1, b.getUTCDate(), reference);
        } catch (error) {
            if (error.message !== 'date_range') throw error;
            next = null;
        }
        return {...elapsed, totalMonths: completedMonths(birth, reference), totalDays: daysBetween(birth, reference), next};
    }

    function baby(birth, reference) {
        const months = completedMonths(birth, reference);
        return {months, years: Math.floor(months / 12), remainingMonths: months % 12, days: daysBetween(birth, reference)};
    }

    function hundred(start, reference) {
        const milestone = iso(rules.addUtcDays(date(start), 99));
        return {date: milestone, days: daysBetween(reference, milestone)};
    }

    function yearGap(first, second, reference) {
        const year = date(reference).getUTCFullYear();
        const minimum = Math.max(1900, year - 100);
        const values = [first, second].map(value => {
            if (!/^\d{4}$/.test(String(value)) || Number(value) < minimum || Number(value) > year) throw new Error('invalid_year');
            return Number(value);
        });
        return Math.abs(values[0] - values[1]);
    }

    return {isoParts, today, daysBetween, dateRange, weekdayRange, holidayRange2027, holidayShift2027, dateShift, calendarInfo, completedMonths, duration, birthday, age, baby, hundred, yearGap};
}));
