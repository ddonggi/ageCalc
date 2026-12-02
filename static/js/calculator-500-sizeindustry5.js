(() => {
    'use strict';

    const cmPerInch = 2.54;
    const invalid = () => { throw new RangeError(); };
    const text = value => String(value ?? '').normalize('NFKC').trim();

    function number(value, min = 0, max = 1e9) {
        const normalized = text(value).replace('−', '-').replace(',', '.');
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)) invalid();
        const result = Number(normalized);
        if (!Number.isFinite(result) || result < min || result > max) invalid();
        return result;
    }

    function count(value, min = 0, max = 1e9) {
        const result = number(value, min, max);
        if (!Number.isInteger(result)) invalid();
        return result;
    }

    function centimeters(value, unit) {
        if (unit === 'cm') return number(value, 0.1, 500);
        if (unit === 'in') return number(value, 0.1, 200) * cmPerInch;
        invalid();
    }

    // Nike men's footwear size chart, in chart order from US men's 3.5 through 22.
    const shoeUk = [3, 3.5, 4, 4.5, 5, 5.5, 6, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11,
        11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 16.5, 17, 17.5, 18, 18.5, 19, 19.5, 20, 20.5, 21];
    const shoeEu = [35.5, 36, 36.5, 37.5, 38, 38.5, 39, 40, 40.5, 41, 42, 42.5, 43, 44, 44.5, 45, 45.5, 46,
        47, 47.5, 48, 48.5, 49, 49.5, 50, 50.5, 51, 51.5, 52, 52.5, 53, 53.5, 54, 54.5, 55, 55.5, 56, 56.5];
    const shoeKr = [225, 230, 235, 235, 240, 240, 245, 250, 255, 260, 265, 270, 275, 280, 285, 290, 295, 300,
        305, 310, 315, 320, 325, 330, 335, 340, 345, 350, 355, 360, 365, 370, 375, 380, 385, 390, 395, 400];
    const footwear = shoeEu.map((eu, i) => ({
        usMen: 3.5 + i / 2, usWomen: 5 + i / 2, uk: shoeUk[i], eu, kr: shoeKr[i], jp: shoeKr[i] / 10,
    }));

    // Nike women's tops and tees international size conversion.
    const clothing = [
        ['XXS', '0', '2', '30', '60'],
        ['XS', '0–2', '4–6', '32–34', '65'],
        ['S', '4–6', '8–10', '36–38', '70'],
        ['M', '8–10', '12–14', '40–42', '75'],
        ['L', '12–14', '16–18', '44–46', '80'],
        ['XL', '16–18', '20–22', '48–50', '85'],
        ['XXL', '20–22', '24–26', '52–54', '90'],
        ['0X', '16W', '22', '50', null],
        ['1X', '18W–20W', '24–26', '52–54', null],
        ['2X', '22W–24W', '28–30', '56–58', null],
        ['3X', '26W–28W', '32–34', '60–62', null],
        ['4X', '30W–32W', '36–38', '64–68', null],
    ].map(([alpha, us, uk, eu, kr]) => ({alpha, us, uk, eu, kr}));

    function matchedSizes(rows, keys, format = String) {
        if (!rows.length) invalid();
        return Object.fromEntries(keys.map(key => {
            const values = [...new Set(rows.map(row => row[key]).filter(value => value != null))];
            return [key, values.length ? values.map(format).join(' / ') : null];
        }));
    }

    function clothingMatches(input, label) {
        if (label == null) return false;
        if (input === label || label.split('–').includes(input)) return true;
        const range = /^(\d+)(W?)–(\d+)\2$/.exec(label);
        const size = /^(\d+)(W?)$/.exec(input);
        if (!range || !size || range[2] !== size[2]) return false;
        const offset = Number(size[1]) - Number(range[1]);
        return offset >= 0 && offset % 2 === 0 && Number(size[1]) <= Number(range[3]);
    }

    // Pandora publishes separate finger-circumference and inner-diameter tables.
    const rings = [
        [3, 44, 14], [3.75, 46, 14.6], [4.5, 48, 15.3], [4.75, 49, 15.6],
        [5, 50, 16], [5.5, 51, 16.2], [6, 52, 16.5], [6.5, 53, 16.9],
        [7, 54, 17.2], [7.25, 55, 17.5], [7.5, 56, 17.8], [8, 57, 18.1],
        [8.5, 58, 18.5], [8.75, 59, 18.8], [9, 60, 19], [10, 62, 19.8], [10.5, 64, 20.4],
    ].map(([us, eu, diameter]) => ({us, eu, diameter}));

    // New Era 59FIFTY fitted-cap chart. Its instructions size up between rows.
    const hats = [
        {cm: 55.8, in: 22, label: '7'},
        {cm: 56.8, in: 22.375, label: '7 1/8'},
        {cm: 57.7, in: 22.75, label: '7 1/4'},
        {cm: 58.7, in: 23.125, label: '7 3/8'},
        {cm: 59.6, in: 23.5, label: '7 1/2'},
        {cm: 60.6, in: 23.875, label: '7 5/8'},
        {cm: 61.5, in: 24.25, label: '7 3/4'},
        {cm: 62.5, in: 24.625, label: '7 7/8'},
        {cm: 63.5, in: 25, label: '8'},
    ];

    function nearestRow(value, rows, key) {
        if (value < rows[0][key] || value > rows.at(-1)[key]) return null;
        return rows.reduce((nearest, row) => Math.abs(row[key] - value) <= Math.abs(nearest[key] - value) ? row : nearest);
    }

    function quantityEmissions(quantity, factor) {
        return quantity === 0 && text(factor) === '' ? 0 : quantity * number(factor);
    }

    function runHours(hours, days) {
        return number(hours, 0, 24) * count(days, 0, 366);
    }

    function inspectedCounts(v) {
        const inspected = count(v.inspected, 1);
        const defective = count(v.defective, 0, inspected);
        return {inspected, defective};
    }

    Object.assign(globalThis.AgeCalc100 ??= {}, {
        431: (v, locale) => {
            const size = number(v.size, 1, 500);
            const keys = Object.keys(footwear[0]);
            if (!keys.includes(v.system)) invalid();
            const format = new Intl.NumberFormat(locale, {useGrouping: false}).format;
            return matchedSizes(footwear.filter(row => row[v.system] === size), keys, format);
        },
        432: v => {
            const size = text(v.size).toUpperCase().replace(/\s+/g, '').replace(/[-‐‑−]/g, '–');
            const keys = Object.keys(clothing[0]);
            if (!keys.includes(v.system)) invalid();
            return matchedSizes(clothing.filter(row => clothingMatches(size, row[v.system])), keys);
        },
        433: v => {
            const waist = centimeters(v.waist, v.unit);
            return {centimeters: waist, inches: waist / cmPerInch};
        },
        434: v => {
            let kr;
            let reference;
            let circumference;
            if (v.measure === 'diameter') {
                const diameter = number(v.value, 5, 40);
                circumference = diameter * Math.PI;
                // Seoul Jewelry Support Center chart, 13.00–22.66 mm at thirds of a millimeter.
                kr = diameter >= 13 && diameter <= 22.66 ? Math.round((diameter - 13) * 3) + 1 : null;
                reference = nearestRow(diameter, rings, 'diameter');
            } else if (v.measure === 'circumference') {
                circumference = number(v.value, 20, 120);
                // Use a finger-size chart here, since the KS gauge diameter is a separate measurement.
                kr = circumference >= 44 && circumference <= 73 ? Math.round(circumference) - 43 : null;
                reference = nearestRow(circumference, rings.filter(ring => ring.eu !== 49), 'eu');
            } else {
                invalid();
            }
            if (kr == null && !reference) invalid();
            return {kr, us: reference?.us ?? null, eu: reference?.eu ?? null, circumference};
        },
        435: v => {
            const underbust = centimeters(v.underbust, v.unit) / cmPerInch;
            const bust = centimeters(v.bust, v.unit) / cmPerInch;
            const band = Math.ceil(Math.round(underbust) / 2) * 2;
            const cupNames = ['A', 'B', 'C', 'D', 'DD/E', 'DDD/F', 'G', 'H', 'I', 'J', 'K'];
            const cup = cupNames[Math.round(bust) - band - 1];
            if (band < 28 || band > 48 || !cup || bust < underbust) invalid();
            return {band, cup, size: band + cup};
        },
        436: v => {
            const head = centimeters(v.head, v.unit);
            const measurement = number(v.head);
            if (measurement < hats[0][v.unit] || measurement > hats.at(-1)[v.unit]) invalid();
            const row = hats.find(size => size[v.unit] >= measurement);
            return {hat: row.label, centimeters: head, inches: head / cmPerInch};
        },
        437: v => {
            const value = number(v.value, 20, 300);
            let target = value;
            if (v.method === 'waist') target += number(v.allowance, 0, 20);
            else if (v.method !== 'belt') invalid();
            return {target, inches: target / cmPerInch};
        },
        438: v => {
            const wrist = number(v.wrist, 60, 350);
            const width = number(v.width, 15, wrist / 2);
            const watch = number(v.watch, 10, 120);
            return {wristInches: wrist / 25.4, faceRatio: watch / width * 100, clearance: width - watch};
        },
        439: v => {
            const neck = centimeters(v.neck, v.unit);
            const chain = centimeters(v.chain, v.unit);
            return {centimeters: chain, inches: chain / cmPerInch, clearance: chain - neck};
        },
        440: v => {
            const total = number(v.price) + number(v.care) - number(v.resale);
            return {total, perWear: total / count(v.wears, 1)};
        },
        441: v => {
            const electricityCO2 = quantityEmissions(number(v.electricity), v.electricityFactor);
            const drivingCO2 = quantityEmissions(number(v.driving), v.drivingFactor);
            const gasCO2 = quantityEmissions(number(v.gas), v.gasFactor);
            const total = electricityCO2 + drivingCO2 + gasCO2;
            return {electricityCO2, drivingCO2, gasCO2, total, tonnes: total / 1000};
        },
        442: v => {
            const consumption = number(v.consumption, 0, 500);
            const fuel = number(v.distance) * consumption / 100;
            const factor = number(v.factor);
            return {fuel, emissions: fuel * factor, gramsPerKm: consumption * factor * 10};
        },
        443: v => {
            const emissions = number(v.energy) * number(v.factor);
            return {emissions, tonnes: emissions / 1000};
        },
        444: v => {
            const perShower = number(v.flow, 0, 500) * number(v.minutes, 0, 1440);
            const total = perShower * count(v.showers);
            return {perShower, total, cubicMeters: total / 1000};
        },
        445: v => {
            const factor = runHours(v.hours, v.days) * count(v.count, 1) / 1000;
            const before = number(v.oldWatts) * factor;
            const after = number(v.newWatts) * factor;
            const savedEnergy = before - after;
            return {before, after, savedEnergy, savedCost: savedEnergy * number(v.rate)};
        },
        446: v => {
            const before = number(v.before);
            const after = number(v.after);
            const savedEnergy = before - after;
            return {savedEnergy, savedCost: savedEnergy * number(v.rate), reduction: before > 0 ? savedEnergy / before * 100 : null};
        },
        447: v => {
            const cost = number(v.cost);
            const netCost = cost - number(v.incentive, 0, cost);
            const annualNet = number(v.benefit) - number(v.operating);
            const years = netCost === 0 ? 0 : annualNet > 0 ? netCost / annualNet : null;
            return {netCost, annualNet, years};
        },
        448: v => {
            const theoretical = number(v.rain) * number(v.area);
            const collected = theoretical * number(v.capture, 0, 100) / 100;
            const storage = text(v.storage) === '' ? null : number(v.storage);
            return {theoretical, collected, stored: storage == null ? null : Math.min(collected, storage),
                overflow: storage == null ? null : Math.max(0, collected - storage)};
        },
        449: v => {
            const activeHours = runHours(v.hours, v.days) * number(v.duty, 0, 100) / 100;
            const energy = number(v.power) * activeHours;
            return {activeHours, energy, cost: text(v.rate) === '' ? null : energy * number(v.rate)};
        },
        450: v => {
            const weeklyCost = number(v.weight) * number(v.price);
            return {weeklyCost, cost: weeklyCost * number(v.weeks, 0, 53)};
        },
        451: v => {
            const planned = number(v.planned, 0.001);
            const running = (planned - number(v.stopped, 0, planned)) * 60;
            const ideal = number(v.ideal, 0.001);
            const total = count(v.total);
            const good = count(v.good, 0, total);
            const idealTotal = ideal * total;
            if (idealTotal - running > Math.max(1e-10, Number.EPSILON * running * 4)) invalid();
            const availability = running / (planned * 60) * 100;
            const performance = running > 0 ? Math.min(1, idealTotal / running) * 100 : null;
            const quality = total > 0 ? good / total * 100 : null;
            const oee = Math.min(running, ideal * good) / (planned * 60) * 100;
            return {availability, performance, quality, oee};
        },
        452: v => {
            const {inspected, defective} = inspectedCounts(v);
            return {defectRate: defective / inspected * 100, conforming: inspected - defective};
        },
        453: v => {
            const {inspected, defective} = inspectedCounts(v);
            return {ppm: defective / inspected * 1e6, defectRate: defective / inspected * 100};
        },
        454: v => {
            const minutes = number(v.minutes, 0.001) / count(v.demand, 1);
            return {minutes, seconds: minutes * 60};
        },
        455: v => {
            const observedMinutes = number(v.minutes, 0.001);
            const units = count(v.units, 1);
            return {seconds: observedMinutes * 60 / units, hourly: units * 60 / observedMinutes};
        },
        456: v => {
            const activeSeconds = number(v.minutes) * 60 * number(v.uptime, 0, 100) / 100;
            const cycleCount = activeSeconds / number(v.cycle, 0.001);
            const cycles = Math.floor(cycleCount + Number.EPSILON * cycleCount);
            const gross = cycles * count(v.machines, 1, 10000) * count(v.perCycle, 1, 10000);
            if (!Number.isSafeInteger(gross)) invalid();
            const expectedGood = gross * number(v.yieldRate, 0, 100) / 100;
            return {cycles, gross, good: expectedGood};
        },
        457: v => {
            const available = number(v.available, 0.001);
            const operating = number(v.operating, 0, available);
            return {utilization: operating / available * 100, idle: available - operating};
        },
        458: v => {
            const input = count(v.input, 1);
            const good = count(v.good, 0, input);
            return {yieldRate: good / input * 100, other: input - good};
        },
        459: v => {
            const volume = number(v.length, 0.001) * number(v.width, 0.001) * number(v.thickness, 0.001) / 1e9;
            const perPlate = volume * number(v.density, 0.001, 100000);
            return {volume, perPlate, mass: perPlate * count(v.count, 1)};
        },
        460: v => {
            const diameter = number(v.diameter, 0.001);
            const thickness = number(v.thickness, 0.001);
            const inner = diameter - 2 * thickness;
            if (inner <= 0) invalid();
            const area = Math.PI * thickness * (diameter - thickness);
            const perMeter = area / 1e6 * number(v.density, 0.001, 100000);
            const perPipe = perMeter * number(v.length, 0.001) / 1000;
            return {inner, perMeter, perPipe, mass: perPipe * count(v.count, 1)};
        },
    });
})();
