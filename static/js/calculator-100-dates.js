(function (root) {
    'use strict';

    const dates = typeof module === 'object' && module.exports
        ? require('./global-calculations.js')
        : root.AgeCalcGlobalRules;

    function number(value, min, max, integer = false) {
        const input = Number(value);
        if (String(value ?? '').trim() === '' || !Number.isFinite(input) ||
            input < min || input > max || (integer && !Number.isInteger(input))) {
            throw new RangeError('입력 범위에 맞는 숫자를 입력해 주세요.');
        }
        return input;
    }

    function choice(value, choices) {
        if (!Object.hasOwn(choices, value)) throw new RangeError('계산에 사용할 항목을 선택해 주세요.');
        return choices[value];
    }

    function shift(date, days, unit = 'day') {
        return dates.dateShift(date, days < 0 ? 'subtract' : 'add', Math.abs(days), unit).date;
    }

    function holidays(value) {
        const input = String(value ?? '').trim();
        if (!input) return [];
        if (input.length > 4800) throw new RangeError('제외할 휴일을 YYYY-MM-DD 형식으로 입력해 주세요.');
        const uniqueDates = [...new Set(input.split(/[\s,;，、]+/).filter(Boolean))];
        try {
            uniqueDates.forEach(date => dates.calendarInfo(date));
        } catch {
            throw new RangeError('제외할 휴일을 YYYY-MM-DD 형식으로 입력해 주세요.');
        }
        return uniqueDates;
    }

    function weekday(date) {
        // The date has already been validated by shared date rules.
        return new Date(`${date}T00:00:00Z`).getUTCDay();
    }

    function businessDays({start, end, inclusion, holidays: excluded}) {
        const inclusive = choice(inclusion, {both: true, start: false});
        if (start > end) throw new RangeError('종료일은 시작일과 같거나 이후여야 합니다.');
        const {weekdays, weekendDays} = dates.weekdayRange(start, end, inclusive);
        const excludedDays = holidays(excluded).filter(date => date >= start && (inclusive ? date <= end : date < end) && [1, 2, 3, 4, 5].includes(weekday(date)));
        return {business: weekdays - excludedDays.length, weekends: weekendDays, holidays: excludedDays.length};
    }

    function monthlyWorkdays({year, month, schedule, holidays: excluded}) {
        const start = dates.isoParts(String(number(year, 1900, 9998, true)).padStart(4, '0'), String(number(month, 1, 12, true)), '1');
        const nextMonth = shift(start, 1, 'month');
        const calendarDays = dates.daysBetween(start, nextMonth);
        const workingWeekdays = choice(schedule, {five: [1, 2, 3, 4, 5], six: [1, 2, 3, 4, 5, 6], weekend: [0, 6]});
        const firstWeekday = weekday(start);
        let scheduledDays = 0;
        for (let offset = 0; offset < calendarDays; offset += 1) {
            if (workingWeekdays.includes((firstWeekday + offset) % 7)) scheduledDays += 1;
        }
        const removed = holidays(excluded).filter(date => date >= start && date < nextMonth && workingWeekdays.includes(weekday(date))).length;
        const workdays = scheduledDays - removed;
        return {workdays, daysOff: calendarDays - workdays, holidays: removed};
    }

    function weekdaysRemaining({reference, end}) {
        const deadline = end || `${reference.slice(0, 4)}-12-31`;
        const delta = dates.daysBetween(reference, deadline);
        if (delta < 0) throw new RangeError('종료일은 기준일과 같거나 이후여야 합니다.');
        if (delta === 0) return {weekdays: 0, weekends: 0};
        const {weekdays, weekendDays} = dates.weekdayRange(shift(reference, 1), deadline, true);
        return {weekdays, weekends: weekendDays};
    }

    function dischargeDay({start, branch, adjustment, reference}) {
        if (start < '2022-01-01') throw new RangeError('2022년 이후 입영·소집일을 입력해 주세요.');
        const months = choice(branch, {army: 18, marines: 18, navy: 20, air: 21, social: 21});
        const adjusted = number(adjustment, -180, 1000, true);
        const anniversary = shift(start, months, 'month');
        // If the anniversary day does not exist in the target month, it ends on the last day of that month.
        const hasAnniversaryDay = anniversary.slice(-2) === start.slice(-2);
        const discharge = shift(anniversary, adjusted - (hasAnniversaryDay ? 1 : 0));
        return {discharge, months, remaining: Math.max(0, dates.daysBetween(reference, discharge))};
    }

    function gestationalAge({start, reference}) {
        const elapsed = dates.daysBetween(start, reference);
        if (elapsed < 0 || elapsed > 315) throw new RangeError('기준일은 마지막 생리 시작일부터 45주 사이로 입력해 주세요.');
        return {weeks: Math.floor(elapsed / 7), days: elapsed % 7, due: shift(start, 280)};
    }

    function dueDate({start, cycle}) {
        return {due: shift(start, 280 + number(cycle, 21, 35, true) - 28)};
    }

    function ovulationDates({start, cycle}) {
        const ovulation = shift(start, number(cycle, 21, 35, true) - 15);
        return {ovulation, fertileStart: shift(ovulation, -5), fertileEnd: ovulation};
    }

    function periodSchedule({start, cycle, length}) {
        const cycleDays = number(cycle, 15, 90, true);
        const periodDays = number(length, 1, 14, true);
        return {next: shift(start, cycleDays), nextEnd: shift(start, cycleDays + periodDays - 1), second: shift(start, 2 * cycleDays)};
    }

    function leapYear({year}) {
        const date = dates.isoParts(String(number(year, 1, 9999, true)).padStart(4, '0'), '1', '1');
        const {yearDays} = dates.calendarInfo(date);
        return {days: yearDays, february: yearDays === 366 ? 29 : 28};
    }

    function isoWeek({date}) {
        if (date > '9999-12-26') throw new RangeError('9999년 12월 26일까지 계산할 수 있습니다.');
        const {isoYear, isoWeek: week} = dates.calendarInfo(date);
        const monday = shift(date, 1 - (weekday(date) || 7));
        return {iso: `${String(isoYear).padStart(4, '0')}-W${String(week).padStart(2, '0')}`, monday, sunday: shift(monday, 6)};
    }

    function bodyMeasure({sex, age, height, weight}, maxAge = 100) {
        return {
            male: choice(sex, {male: true, female: false}),
            age: number(age, 19, maxAge, true),
            height: number(height, 100, 250),
            weight: number(weight, 30, 350),
        };
    }

    function restingEnergy(values) {
        const {male, age, height, weight} = bodyMeasure(values, 78);
        const energy = 10 * weight + 6.25 * height - 5 * age + (male ? 5 : -161);
        if (energy <= 0) throw new RangeError('나이, 키, 몸무게 입력값을 확인해 주세요.');
        return {energy};
    }

    const adultEnergyCoefficients = {
        male: {
            inactive: [753.07, 10.83, 6.50, 14.10],
            low: [581.47, 10.83, 8.30, 14.94],
            active: [1004.82, 10.83, 6.52, 15.91],
            very: [-517.88, 10.83, 15.61, 19.11],
        },
        female: {
            inactive: [584.90, 7.01, 5.72, 11.71],
            low: [575.77, 7.01, 6.60, 12.14],
            active: [710.25, 7.01, 6.54, 12.34],
            very: [511.83, 7.01, 9.07, 12.56],
        },
    };

    function maintenanceEnergy(values) {
        const {age, height, weight} = bodyMeasure(values);
        const [constant, ageFactor, heightFactor, weightFactor] = choice(values.activity, adultEnergyCoefficients[values.sex]);
        return {energy: constant - ageFactor * age + heightFactor * height + weightFactor * weight};
    }

    function macros({energy, carbs, protein, fat}) {
        const totalEnergy = number(energy, 500, 10000);
        const parts = [carbs, protein, fat].map(part => number(part, 0, 100));
        if (Math.abs(parts.reduce((sum, part) => sum + part, 0) - 100) > 1e-8) throw new RangeError('탄수화물·단백질·지방 비율의 합을 100%로 맞춰 주세요.');
        return {carbs: totalEnergy * parts[0] / 400, protein: totalEnergy * parts[1] / 400, fat: totalEnergy * parts[2] / 900};
    }

    function proteinByWeight({weight}) {
        const kg = number(weight, 30, 350);
        return {rda: kg * 0.8, athleteLow: kg * 1.4, athleteHigh: kg * 2};
    }

    function lossProjection({weight, goal, weekly, start}) {
        const lost = number(weight, 30, 350) - number(goal, 30, 350);
        if (lost < 0) throw new RangeError('목표 체중은 현재 체중과 같거나 작아야 합니다.');
        const weeks = lost / number(weekly, 0.1, 1);
        return {lost, weeks, date: shift(start, Math.ceil(weeks * 7))};
    }

    function targetHeartRate({age}) {
        const max = 220 - number(age, 20, 100, true);
        const range = (from, to) => `${Math.round(max * from)}–${Math.round(max * to)}`;
        return {max, moderate: range(0.5, 0.7), vigorous: range(0.7, 0.85)};
    }

    function dailyWater({sex, consumed}) {
        const [total, drinks] = choice(sex, {male: [3.7, 3], female: [2.7, 2.2]});
        return {total, drinks, remainder: Math.max(0, drinks - number(consumed, 0, 20))};
    }

    function runningSpeed({mode, pace, speed}) {
        const kmPerMile = 1.609344;
        choice(mode, {pace: true, speed: true});
        const clock = seconds => {
            const rounded = Math.round(seconds);
            return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}`;
        };
        let seconds;
        if (mode === 'pace') {
            const parts = /^(\d{1,2}):([0-5]\d)$/.exec(String(pace ?? '').trim());
            if (!parts) throw new RangeError('페이스를 분:초 형식으로 입력해 주세요. 예: 5:00');
            seconds = number(Number(parts[1]) * 60 + Number(parts[2]), 60, 7200);
        } else {
            seconds = 3600 / number(speed, 0.5, 60);
        }
        const kph = 3600 / seconds;
        return {kph, mph: kph / kmPerMile, kmPace: clock(seconds), milePace: clock(seconds * kmPerMile)};
    }

    function oneRepMax({weight, repetitions}) {
        const kg = number(weight, 0.1, 1000);
        const count = number(repetitions, 1, 10, true);
        return {maximum: kg * 36 / (37 - count)};
    }

    function exerciseEnergy({weight, minutes, activity}) {
        const relativeIntensity = choice(activity, {walk: 3.8, run: 9.3, bike: 6.8});
        const baseline = number(weight, 30, 350) * number(minutes, 1, 600) / 60;
        return {met: relativeIntensity, total: baseline * relativeIntensity, active: baseline * (relativeIntensity - 1)};
    }

    root.AgeCalc100 ??= {};
    Object.assign(root.AgeCalc100, {
        56: businessDays, 57: monthlyWorkdays, 58: weekdaysRemaining, 59: dischargeDay,
        60: gestationalAge, 61: dueDate, 62: ovulationDates, 63: periodSchedule,
        64: leapYear, 65: isoWeek, 66: restingEnergy, 67: maintenanceEnergy, 68: macros,
        69: proteinByWeight, 70: lossProjection, 71: targetHeartRate, 72: dailyWater,
        73: runningSpeed, 74: oneRepMax, 75: exerciseEnergy,
    });
}(globalThis));
