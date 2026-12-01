(() => {
    'use strict';
    const n = (v, k) => Number(v[k]);
    const percent = (v, k) => n(v, k) / 100;
    const sum = (v, keys) => keys.reduce((total, key) => total + n(v, key), 0);
    const day = 86400000;
    const hour = 3600000;
    const invalid = () => { throw new RangeError(); };

    function date(input) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) invalid();
        const value = new Date(input + 'T00:00:00Z');
        if (!Number.isFinite(value.valueOf()) || value.toISOString().slice(0, 10) !== input) invalid();
        return value.valueOf();
    }

    function time(input) {
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input)) invalid();
        const [h, m] = input.split(':').map(Number);
        return h * hour + m * 60000;
    }

    function civil(instant, zone) {
        const formatter = new Intl.DateTimeFormat('en-CA', {
            timeZone: zone, calendar: 'gregory', numberingSystem: 'latn',
            year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit',
            minute: '2-digit', hourCycle: 'h23',
        });
        const parts = Object.fromEntries(formatter.formatToParts(instant).map(p => [p.type, p.value]));
        const dayString = `${parts.year}-${parts.month}-${parts.day}`;
        const clockString = `${parts.hour}:${parts.minute}`;
        return {display: dayString + ' ' + clockString, offset: (date(dayString) + time(clockString) - instant) / hour};
    }

    function zones(v) {
        return [v.fromCustom?.trim() || v.from, v.toCustom?.trim() || v.to];
    }

    function convertTime(v) {
        const [from, to] = zones(v);
        const wallTime = date(v.day) + time(v.time);
        // Candidate offsets on either side of a daylight-saving or date-line transition.
        const offsets = new Set([-2, -1, 0, 1, 2].map(delta => civil(wallTime + delta * day, from).offset));
        const wallDisplay = new Date(wallTime).toISOString().slice(0, 16).replace('T', ' ');
        const choices = [...offsets].map(offset => wallTime - offset * hour)
            .filter(instant => civil(instant, from).display === wallDisplay).sort((a, b) => a - b);
        if (!choices.length) throw new RangeError('이 날짜에는 입력한 현지 시각이 없습니다. 시간대 전환 전후의 시각을 확인해 주세요.');
        const instant = v.overlap === 'later' ? choices.at(-1) : choices[0];
        const src = civil(instant, from);
        const dst = civil(instant, to);
        return {target: dst.display, utc: new Date(instant).toISOString().slice(0, 16).replace('T', ' '), difference: dst.offset - src.offset};
    }

    function projectEnd(v) {
        const workload = n(v, 'hours');
        const days = Math.ceil(workload / n(v, 'daily'));
        let candidate = date(v.start);
        let done = 0;
        while (done < days) {
            const weekday = new Date(candidate).getUTCDay();
            if (v.schedule === 'all' || (weekday !== 0 && weekday !== 6)) done += 1;
            if (done < days) candidate += day;
        }
        return {date: new Date(candidate).toISOString().slice(0, 10), days, elapsed: (candidate - date(v.start)) / day + 1};
    }

    function currency(v) {
        const source = n(v, 'cash');
        const portions = ['food', 'transport', 'other'].map(k => percent(v, k));
        if (sum(v, ['food', 'transport', 'other']) > 100 + 1e-9 || n(v, 'fee') > source) invalid();
        const local = (source - n(v, 'fee')) * n(v, 'rate');
        return {local, food: local * portions[0], transport: local * portions[1],
            other: local * portions[2], spare: local * Math.max(0, 1 - portions.reduce((total, value) => total + value, 0))};
    }

    function weightedProgress(v) {
        const tasks = ['a', 'b', 'c'];
        const total = sum(v, tasks.map(key => key + 'Weight'));
        if (!total) invalid();
        const complete = tasks.reduce((value, key) => value + n(v, key + 'Weight') * percent(v, key + 'Progress'), 0);
        return {progress: complete / total * 100, complete, remaining: total - complete};
    }

    function speed(v, k) { return n(v, k + 'Units') / n(v, k + 'Hours'); }

    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        281(v) {
            const weight = sum(v, ['a', 'b', 'c']);
            if (!weight) invalid();
            const hours = n(v, 'total');
            return {a: hours * n(v, 'a') / weight, b: hours * n(v, 'b') / weight, c: hours * n(v, 'c') / weight};
        },
        282(v) {
            const value = n(v, 'people') * n(v, 'minutes') / 60;
            const labor = value * n(v, 'rate');
            return {hours: value, labor, total: labor + n(v, 'fixed')};
        },
        283(v) {
            const previous = speed(v, 'before');
            const current = speed(v, 'after');
            return {previous, current, increase: (current / previous - 1) * 100};
        },
        284: projectEnd,
        285(v) {
            const days = n(v, 'days');
            const buffer = Math.ceil(days * percent(v, 'reserve'));
            return {buffer, total: days + buffer};
        },
        286(v) {
            const active = n(v, 'minutes') - n(v, 'idle');
            if (active <= 0) invalid();
            const units = n(v, 'units');
            return {active, perHour: 60 * units / active, perMinute: units / active};
        },
        287(v) {
            const target = n(v, 'target');
            const current = n(v, 'current');
            return {achievement: current / target * 100, remaining: Math.max(0, target - current), beyond: Math.max(0, current - target)};
        },
        288: weightedProgress,
        289(v) {
            const hours = n(v, 'frequency') * (n(v, 'before') - n(v, 'after')) / 60;
            const monthly = hours * n(v, 'rate') - n(v, 'recurring');
            const setup = n(v, 'setup');
            const annual = 12 * monthly - setup;
            const firstYearCost = setup + 12 * n(v, 'recurring');
            return {hours, monthly, annual, roi: firstYearCost > 0 ? annual / firstYearCost * 100 : null,
                payback: monthly > 0 ? setup / monthly : null};
        },
        290(v) {
            const units = n(v, 'units');
            const people = n(v, 'people');
            const hours = n(v, 'hours');
            const cost = n(v, 'cost');
            return {perPerson: units / people, perHour: units / hours,
                costEach: units > 0 ? cost / units : null, perCost: cost > 0 ? units / cost : null};
        },
        291: convertTime,
        292(v) {
            const instant = date(v.day) + time(v.time);
            const [origin, destination] = zones(v);
            const from = civil(instant, origin);
            const to = civil(instant, destination);
            return {from: from.display, to: to.display, fromOffset: from.offset, toOffset: to.offset, difference: to.offset - from.offset};
        },
        293(v) {
            const nights = (date(v.end) - date(v.start)) / day;
            if (nights < 0) invalid();
            return {nights, days: nights + 1};
        },
        294(v) {
            const saved = n(v, 'cash') - n(v, 'charges');
            const perMile = saved / n(v, 'miles');
            return {saved, perMile, perThousand: perMile * 1000};
        },
        295(v) {
            const weight = n(v, 'weight');
            const bags = n(v, 'bags');
            const max = n(v, 'limit');
            const capacity = bags * max;
            return {each: weight / bags, capacity, surplus: Math.max(0, weight - capacity), minimum: Math.ceil(weight / max)};
        },
        296(v) {
            const distance = n(v, 'distance') * n(v, 'legs');
            const perPerson = distance * n(v, 'factor');
            return {distance, perPerson, total: perPerson * n(v, 'people')};
        },
        297: currency,
        298(v) {
            const daily = n(v, 'video') / 60 * n(v, 'videoRate') + n(v, 'audio') / 60 * n(v, 'audioRate') + n(v, 'other');
            const trip = daily * n(v, 'days');
            return {daily, trip, reserve: trip * (1 + percent(v, 'buffer'))};
        },
        299(v) {
            const rental = n(v, 'days') * n(v, 'daily') + sum(v, ['insurance', 'fuel', 'tolls', 'other']);
            return {rental, each: rental / n(v, 'people'), eachDaily: rental / n(v, 'people') / n(v, 'days')};
        },
        300(v) {
            const personDays = n(v, 'days') * n(v, 'people');
            const available = n(v, 'budget') - n(v, 'fixed');
            return {available, groupDaily: available / n(v, 'days'), personDaily: available / personDays};
        },
    });
})();
