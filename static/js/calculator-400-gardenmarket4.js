(() => {
    'use strict';

    const n = (value, key) => Number(value[key]);
    const fraction = (value, key) => n(value, key) / 100;
    const sum = (value, ...keys) => keys.reduce((total, key) => total + n(value, key), 0);
    const utcDay = 86400000;

    function divide(value, denominator) {
        if (!(denominator > 0)) throw new RangeError();
        return value / denominator;
    }

    // Normalize values within floating-point noise of a whole pack/plant.
    function nearestInteger(value) {
        const integer = Math.round(value);
        return Math.abs(value - integer) <= Number.EPSILON * 4 * Math.max(1, value) ? integer : value;
    }

    const packets = (need, size) => Math.ceil(nearestInteger(divide(need, size)));
    const fits = (length, spacing) => Math.floor(nearestInteger(divide(length, spacing)));

    function dateAfter(date, days) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new RangeError();
        const start = new Date(date + 'T00:00:00Z');
        if (!Number.isFinite(start.valueOf()) || start.toISOString().slice(0, 10) !== date) throw new RangeError();
        return new Date(start.valueOf() + days * utcDay).toISOString().split('T')[0];
    }

    const gestation = {
        dog_mating: [58, 72],
        dog_ovulation: [59, 67],
        cat_mating: [63, 67],
    };

    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        351(v) {
            const upper = n(v, 'upper') / 2;
            const lower = n(v, 'lower') / 2;
            const volume = Math.PI * n(v, 'fillHeight') * (upper ** 2 + upper * lower + lower ** 2) / 3 / 1000;
            const soil = volume * n(v, 'count') * (1 + fraction(v, 'extra'));
            return {volume, soil, bags: packets(soil, n(v, 'bagVolume'))};
        },
        352(v) {
            const area = n(v, 'length') * n(v, 'width');
            const volume = area * n(v, 'depth') / 100 * n(v, 'count');
            const liters = volume * (1 + fraction(v, 'extra')) * 1000;
            return {area, volume, liters, bags: packets(liters, n(v, 'bagVolume'))};
        },
        353(v) {
            const volume = n(v, 'area') * Math.max(0, n(v, 'depth') - n(v, 'existing')) * 10;
            const liters = volume * (1 + fraction(v, 'extra'));
            return {volume, liters, cubic: liters / 1000, bags: packets(liters, n(v, 'bagVolume'))};
        },
        354(v) {
            const rows = fits(n(v, 'width') * 100, n(v, 'rowGap'));
            const plantsPerRow = fits(n(v, 'length') * 100, n(v, 'plantGap'));
            return {rows, plantsPerRow, total: rows * plantsPerRow};
        },
        355(v) {
            const seed = n(v, 'area') * n(v, 'rate') / 1000;
            const order = seed * (1 + fraction(v, 'extra'));
            return {seed, order, bags: packets(order, n(v, 'bagWeight'))};
        },
        356(v) {
            if (sum(v, 'nitrogen', 'phosphate', 'potash') > 100 + 1e-9) throw new RangeError();
            const mass = n(v, 'mass');
            return {
                nitrogen: mass * fraction(v, 'nitrogen'),
                phosphate: mass * fraction(v, 'phosphate'),
                potash: mass * fraction(v, 'potash'),
            };
        },
        357(v) {
            const net = n(v, 'area') * Math.max(0, n(v, 'depth') - n(v, 'rain'));
            const gross = divide(net, fraction(v, 'efficiency'));
            return {net, gross, runtime: divide(gross, n(v, 'flow'))};
        },
        358(v) {
            const gross = n(v, 'area') * n(v, 'rate');
            const saleable = gross * fraction(v, 'saleable');
            return {gross, saleable, loss: gross - saleable};
        },
        359(v) {
            const min = n(v, 'minDays');
            const max = n(v, 'maxDays');
            if (max < min) throw new RangeError();
            return {earliest: dateAfter(v.sown, min), latest: dateAfter(v.sown, max)};
        },
        360(v) {
            const width = n(v, 'width');
            const length = n(v, 'length');
            const walls = n(v, 'wallHeight');
            const ridge = n(v, 'ridgeHeight');
            if (ridge < walls) throw new RangeError();
            return {floor: width * length, crossSection: width * (walls + ridge) / 2,
                volume: width * length * (walls + ridge) / 2};
        },
        361(v) {
            const gross = n(v, 'length') * n(v, 'width') * n(v, 'waterHeight') / 1000;
            const displacement = n(v, 'displacement');
            if (displacement > gross) throw new RangeError();
            const net = gross - displacement;
            return {gross, net, gallons: net / 3.785411784};
        },
        362(v) {
            const replacement = n(v, 'capacity') * fraction(v, 'change');
            return {replacement, remaining: n(v, 'capacity') - replacement,
                gallons: replacement / 3.785411784};
        },
        363(v) {
            const capacity = n(v, 'capacity');
            const measured = n(v, 'flow') * (1 - fraction(v, 'loss'));
            const desired = capacity * n(v, 'target');
            return {measured, turns: divide(measured, capacity), desired};
        },
        364(v) {
            const grams = n(v, 'batch') * n(v, 'productRate');
            return {grams, kilograms: grams / 1000};
        },
        365(v) {
            const edgeAverage = (n(v, 'frontDepth') + n(v, 'backDepth')) / 2;
            const liters = n(v, 'length') * n(v, 'width') * edgeAverage / 1000;
            const kilograms = liters * n(v, 'density');
            return {liters, kilograms, bags: packets(kilograms, n(v, 'bagWeight'))};
        },
        366(v) {
            const dailyAmount = n(v, 'grams') * n(v, 'count') / 1000;
            const dailyCost = dailyAmount * divide(n(v, 'bagPrice'), n(v, 'bagWeight'));
            return {dailyCost, monthlyCost: dailyCost * n(v, 'days'), monthlyKg: dailyAmount * n(v, 'days')};
        },
        367(v) {
            const annual = sum(v, 'food', 'medical', 'other');
            const recurring = annual * n(v, 'years');
            return {annual, recurring, total: n(v, 'initial') + recurring};
        },
        368(v) {
            const days = divide(n(v, 'stock') * 1000, n(v, 'grams') * n(v, 'count'));
            const completeDays = Math.floor(nearestInteger(days));
            return {days, completeDays, date: dateAfter(v.start, completeDays)};
        },
        369(v) {
            const period = n(v, 'days');
            const fills = 1 + Math.floor((period - 1) / n(v, 'interval'));
            const initialFill = n(v, 'length') * n(v, 'width') * n(v, 'depth') / 1000 * n(v, 'boxes');
            const total = initialFill * fills + n(v, 'weekly') * period / 7;
            return {initialFill, fills, total, packs: packets(total, n(v, 'packVolume'))};
        },
        370(v) {
            const interval = gestation[v.basis];
            if (!Array.isArray(interval)) throw new RangeError();
            return {start: dateAfter(v.reference, interval[0]), end: dateAfter(v.reference, interval[1]),
                minimum: interval[0], maximum: interval[1]};
        },
        371(v) {
            const multiple = divide(n(v, 'revenue'), n(v, 'spend'));
            return {multiple, percent: multiple * 100};
        },
        372(v) {
            const contribution = n(v, 'revenue') * fraction(v, 'margin');
            const profit = contribution - n(v, 'cost');
            return {contribution, profit, roi: divide(profit, n(v, 'cost')) * 100};
        },
        373(v) {
            return {cpc: divide(n(v, 'spend'), n(v, 'clicks'))};
        },
        374(v) {
            return {cpm: divide(n(v, 'spend') * 1000, n(v, 'impressions'))};
        },
        375(v) {
            return {ctr: divide(n(v, 'clicks') * 100, n(v, 'impressions'))};
        },
        376(v) {
            return {cpa: divide(n(v, 'spend'), n(v, 'conversions'))};
        },
        377(v) {
            const total = sum(v, 'marketing', 'sales');
            return {total, cac: divide(total, n(v, 'newCustomers'))};
        },
        378(v) {
            const revenue = n(v, 'order') * n(v, 'frequency') * n(v, 'years');
            const contribution = revenue * fraction(v, 'margin');
            return {revenue, contribution, net: contribution - n(v, 'cac')};
        },
        379(v) {
            if (n(v, 'converted') > n(v, 'visits')) throw new RangeError();
            return {rate: divide(n(v, 'converted') * 100, n(v, 'visits'))};
        },
        380(v) {
            const orders = packets(n(v, 'target'), n(v, 'order'));
            const visits = packets(orders, fraction(v, 'rate'));
            return {orders, visits};
        },
    });
})();
