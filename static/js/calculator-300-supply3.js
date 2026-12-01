(() => {
    'use strict';

    const values = (input, ...keys) => keys.map(key => Number(input[key]));
    const sum = (nums) => nums.reduce((total, n) => total + n, 0);
    const product = (nums) => nums.reduce((total, n) => total * n, 1);
    const day = 86400000;

    function dateValue(text) {
        const stamp = Date.parse(text + 'T00:00:00Z');
        if (!/^\d{4}-\d{2}-\d{2}$/u.test(text) || !Number.isFinite(stamp)
            || new Date(stamp).toISOString().slice(0, 10) !== text) throw new RangeError();
        return stamp;
    }

    function addDays(stamp, count, weekdays, holidays) {
        let remaining = count;
        let date = stamp;
        while (remaining > 0) {
            date += day;
            const weekday = new Date(date).getUTCDay();
            if (!weekdays || (weekday !== 0 && weekday !== 6 && !holidays.has(date))) remaining -= 1;
        }
        return new Date(date).toISOString().slice(0, 10);
    }

    function wholeUnits(capacity, size) {
        const ratio = capacity / size;
        const nearest = Math.round(ratio);
        return Math.abs(ratio - nearest) <= Number.EPSILON * Math.abs(ratio) * 2
            ? nearest
            : Math.floor(ratio);
    }

    function packsForGrid(space, box) {
        const count = product(space.map((size, index) => wholeUnits(size, box[index])));
        if (!Number.isSafeInteger(count)) throw new RangeError();
        return count;
    }

    function costs(input) {
        const text = input.items.trim();
        const lines = text.split(/\r?\n/u);
        if (!text || lines.length > 40) throw new RangeError();
        const ingredients = lines.map(line => {
            const columns = line.trim().split(';');
            if (columns.length !== 3 || !columns.every(column => /^\s*\d+(?:[.,]\d+)?\s*$/u.test(column))) {
                throw new RangeError();
            }
            const [used, purchased, price] = columns.map(column => Number(column.trim().replace(',', '.')));
            if (purchased <= 0 || Math.max(used, purchased, price) > 1e12) throw new RangeError();
            return used / purchased * price;
        });
        const ingredientsCost = sum(ingredients);
        const total = ingredientsCost + Number(input.extra);
        return {ingredientsCost, total, perServing: total / Number(input.servings), count: ingredients.length};
    }

    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        261(input) {
            const [flour, water, salt, yeast, other, desired] = values(input, 'flour', 'water', 'salt', 'yeast', 'other', 'desired');
            const batch = flour + water + salt + yeast + other;
            const factor = desired / batch;
            return {waterPct: water / flour * 100, saltPct: salt / flour * 100, yeastPct: yeast / flour * 100,
                otherPct: other / flour * 100, totalPct: batch / flour * 100, flourScaled: flour * factor,
                waterScaled: water * factor, saltScaled: salt * factor, yeastScaled: yeast * factor, otherScaled: other * factor};
        },
        262(input) {
            const [flour, water, starter, starterPct, target] = values(input, 'flour', 'water', 'starter', 'starterPct', 'target');
            const flourInStarter = starter / (1 + starterPct / 100);
            const totalFlour = flour + flourInStarter;
            const totalWater = water + starter - flourInStarter;
            return {hydration: totalWater / totalFlour * 100, totalFlour, totalWater,
                adjustment: totalFlour * target / 100 - totalWater};
        },
        263(input) {
            const [starter, flour, water, target] = values(input, 'starterRatio', 'flourRatio', 'waterRatio', 'target');
            const part = target / (starter + flour + water);
            return {starter: part * starter, flour: part * flour, water: part * water, total: target};
        },
        264(input) {
            const [balls, size, hydration, salt, yeast, oil] = values(input, 'balls', 'size', 'hydration', 'salt', 'yeast', 'oil');
            const total = balls * size;
            const flour = total / (1 + (hydration + salt + yeast + oil) / 100);
            return {total, flour, water: flour * hydration / 100, salt: flour * salt / 100,
                yeast: flour * yeast / 100, oil: flour * oil / 100};
        },
        265(input) {
            const [originalFlour, originalYeast, flour] = values(input, 'originalFlour', 'originalYeast', 'flour');
            const yeastPct = originalYeast / originalFlour * 100;
            return {yeastPct, yeast: flour * yeastPct / 100, factor: flour / originalFlour};
        },
        266(input) {
            const [coffee, ratio, plannedWater] = values(input, 'coffee', 'ratio', 'plannedWater');
            return {water: coffee * ratio, coffee: plannedWater / ratio, ratio: '1 : ' + ratio};
        },
        267(input) {
            const [dose, drink, tds] = values(input, 'coffee', 'drink', 'tds');
            const solids = drink * tds / 100;
            if (solids > dose) throw new RangeError();
            return {yield: solids / dose * 100, solids, ratio: drink / dose};
        },
        268(input) {
            const [water, concentration] = values(input, 'water', 'concentration');
            const salt = water * concentration / (100 - concentration);
            return {salt, solution: water + salt};
        },
        269(input) {
            const [a, b, target, total] = values(input, 'a', 'b', 'target', 'targetMass');
            if (a === b || target < Math.min(a, b) || target > Math.max(a, b)) throw new RangeError();
            const portionA = (target - b) / (a - b);
            return {aMass: total * portionA, bMass: total * (1 - portionA), cocoa: total * target / 100};
        },
        270: costs,
        271(input) {
            const [length, width, height, boxes] = values(input, 'length', 'width', 'height', 'boxes');
            const cubics = length * width * height / 1e6;
            return {single: cubics, liters: cubics * 1000, total: cubics * boxes};
        },
        272(input) {
            const space = values(input, 'length', 'width', 'height');
            const [a, b, c] = values(input, 'boxLength', 'boxWidth', 'boxHeight');
            const [boxWeight, payload] = values(input, 'boxWeight', 'payload');
            const orientations = [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]];
            const best = orientations.reduce((winner, box) => packsForGrid(space, box) > packsForGrid(space, winner) ? box : winner);
            const grid = packsForGrid(space, best);
            const weightBound = wholeUnits(payload, boxWeight);
            const estimate = Math.min(grid, weightBound);
            return {grid, weightBound, estimate, mass: estimate * boxWeight,
                orientation: grid ? best.join(' × ') : null};
        },
        273(input) {
            const [length, width, remainingHeight, a, b, c, boxWeight, payload] = values(input,
                'length', 'width', 'remainingHeight', 'boxLength', 'boxWidth', 'boxHeight', 'boxWeight', 'payload');
            const perLayer = Math.max(packsForGrid([length, width], [a, b]), packsForGrid([length, width], [b, a]));
            const layers = wholeUnits(remainingHeight, c);
            const grid = perLayer * layers;
            if (!Number.isSafeInteger(grid)) throw new RangeError();
            const estimate = Math.min(grid, wholeUnits(payload, boxWeight));
            return {perLayer, layers, estimate, mass: estimate * boxWeight,
                loadHeight: perLayer ? Math.ceil(estimate / perLayer) * c : 0};
        },
        274(input) {
            const [length, width, height, packages, mass] = values(input, 'length', 'width', 'height', 'boxes', 'mass');
            const volume = length * width * height * packages / 1e6;
            const metric = mass / volume;
            return {volume, metric, imperial: metric * (0.3048 ** 3) / 0.45359237};
        },
        275(input) {
            const [prep, early, late] = values(input, 'prep', 'early', 'late');
            if (![prep, early, late].every(n => Number.isInteger(n) && n >= 0 && n <= 365) || early > late) {
                throw new RangeError();
            }
            const start = dateValue(input.start);
            const weekdays = input.days === 'weekdays';
            const holidays = new Set(weekdays && input.holidays.trim() ? input.holidays.trim().split(/[;,\s]+/u).map(dateValue) : []);
            return {early: addDays(start, prep + early, weekdays, holidays),
                late: addDays(start, prep + late, weekdays, holidays), minDays: prep + early, maxDays: prep + late};
        },
        276(input) {
            const [demand, demandSD, lead, leadSD, z] = values(input, 'demand', 'demandSD', 'lead', 'leadSD', 'service');
            if (lead === 0 && leadSD > 0) throw new RangeError();
            const leadDemandSD = Math.hypot(Math.sqrt(lead) * demandSD, demand * leadSD);
            const safety = Math.ceil(z * leadDemandSD);
            return {safety, leadDemandSD, reorder: Math.ceil(demand * lead + safety)};
        },
        277(input) {
            const [demand, lead, safety, available, incoming, backlog] = values(input,
                'demand', 'lead', 'safety', 'available', 'incoming', 'backlog');
            const duringLead = demand * lead;
            const reorder = Math.ceil(duringLead + safety);
            const position = available + incoming - backlog;
            return {reorder, duringLead, position, headroom: position - reorder};
        },
        278(input) {
            const [demand, orderCost, holdingCost] = values(input, 'demand', 'orderCost', 'holdingCost');
            const quantity = Math.sqrt(2 * demand * orderCost / holdingCost);
            const orders = demand / quantity;
            const total = orders * orderCost + quantity * holdingCost / 2;
            return {quantity, orders, total};
        },
        279(input) {
            const [salesCost, start, end, period] = values(input, 'salesCost', 'start', 'end', 'period');
            const average = (start + end) / 2;
            if (average === 0) throw new RangeError();
            const turnover = salesCost / average;
            return {average, turnover, days: turnover > 0 ? period / turnover : null};
        },
        280(input) {
            const [base, fuel, other, units, weight] = values(input, 'base', 'fuel', 'other', 'units', 'weight');
            const total = base + fuel + other;
            return {total, perUnit: total / units, perKg: weight > 0 ? total / weight : null};
        },
    });
})();
