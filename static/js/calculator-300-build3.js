(() => {
    'use strict';

    const num = (form, key) => Number(form[key]);
    const factor = (form, key) => 1 + num(form, key) / 100;
    const rad = (degrees) => degrees * Math.PI / 180;
    const deg = (radians) => radians * 180 / Math.PI;
    const gravity = 9.80665;
    const ceiling = (value) => Math.ceil(value - 8 * Number.EPSILON * Math.abs(value));
    const floor = (value) => Math.floor(value + 8 * Number.EPSILON * Math.max(1, value));

    function net(gross, excluded) {
        if (excluded > gross) throw new RangeError('제외 면적이 전체 면적보다 큽니다.');
        return gross - excluded;
    }

    function covering(form, unitSize) {
        const area = num(form, 'area');
        const purchaseArea = area * factor(form, 'extra');
        const units = ceiling(purchaseArea / unitSize);
        const pack = num(form, 'pack');
        const packs = ceiling(units / pack);
        return {purchaseArea, units, packs, purchased: packs * pack};
    }

    function paint(v) {
        const grossArea = 2 * (num(v, 'length') + num(v, 'width')) * num(v, 'height');
        const painted = net(grossArea, num(v, 'openings')) +
            (v.ceiling === 'yes' ? num(v, 'length') * num(v, 'width') : 0);
        const litres = painted * num(v, 'coats') / num(v, 'coverage') * factor(v, 'extra');
        return {area: painted, litres, cans: ceiling(litres / num(v, 'can'))};
    }

    function wallpaper(v) {
        const minimumLength = num(v, 'height') + num(v, 'trim') / 100;
        const repeat = num(v, 'repeat') / 100;
        const cut = repeat ? ceiling(minimumLength / repeat) * repeat : minimumLength;
        const usable = floor(num(v, 'rollLength') / cut);
        if (usable < 1) throw new RangeError('롤 길이가 벽지 한 폭의 절단 길이보다 짧습니다.');
        const drops = ceiling(num(v, 'width') / num(v, 'rollWidth'));
        return {cut, drops, usable, rolls: ceiling(ceiling(drops * factor(v, 'extra')) / usable)};
    }

    function concrete(v) {
        const volume = num(v, 'length') * num(v, 'width') * num(v, 'depth') / 100;
        const order = volume * factor(v, 'extra');
        return {volume, order, litres: order * 1000, bags: ceiling(order * 1000 / num(v, 'yield'))};
    }

    function mortar(v) {
        const dry = num(v, 'volume') * num(v, 'dryFactor');
        const cement = dry / (1 + num(v, 'sandParts'));
        return {dry, cement, sand: dry - cement, cementKg: cement * num(v, 'density')};
    }

    function bricks(v) {
        const area = net(num(v, 'length') * num(v, 'height'), num(v, 'openings'));
        const joint = num(v, 'joint');
        const face = (num(v, 'brickLength') + joint) * (num(v, 'brickHeight') + joint) / 1e6;
        const raw = area / face;
        return {area, units: ceiling(raw), order: ceiling(raw * factor(v, 'extra'))};
    }

    function stairs(v) {
        const rise = num(v, 'rise');
        const risers = Math.max(2, ceiling(rise / num(v, 'target')));
        const treads = risers - 1;
        const actual = rise / risers;
        const depth = num(v, 'run') / treads;
        return {risers, treads, actual, depth, pitch: deg(Math.atan2(actual, depth))};
    }

    const fitLabels = {
        ko: ['공간 부족', '배치 가능'],
        en: ['Insufficient space', 'Fits'],
        ja: ['スペース不足', '配置可能'],
        es: ['Espacio insuficiente', 'Cabe'],
        pt: ['Espaço insuficiente', 'Cabe'],
        zh: ['空间不足', '可以放置'],
    };

    function furniture(v, locale = 'en') {
        const length = num(v, 'length');
        const width = num(v, 'width');
        const itemLength = num(v, 'itemLength');
        const itemWidth = num(v, 'itemWidth');
        const clearance = num(v, 'clearance') / 100;
        const normalGap = Math.min(length - itemLength, width - itemWidth);
        const rotateGap = Math.min(length - itemWidth, width - itemLength);
        const labels = fitLabels[locale.split('-')[0]] ?? fitLabels.en;
        const fits = gap => labels[Number(gap >= 2 * clearance - 1e-12)];
        return {area: length * width, direct: fits(normalGap), turned: fits(rotateGap),
            gap: Math.max(normalGap, rotateGap) / 2};
    }

    function ballMotion(v) {
        const angle = rad(num(v, 'angle'));
        const speed = num(v, 'speed');
        const vertical = speed * Math.sin(angle);
        const horizontal = speed * Math.cos(angle);
        const time = 2 * vertical / gravity;
        return {time, height: vertical ** 2 / (2 * gravity), distance: horizontal * time};
    }

    const colors = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
    const tolerance = {brown: 1, red: 2, green: 0.5, blue: 0.25, violet: 0.1, grey: 0.05, gold: 5, silver: 10, none: 20};

    function colorBands(v) {
        const digits = colors.indexOf(v.first) * 10 + colors.indexOf(v.second);
        const significant = v.third === 'none' ? digits : digits * 10 + colors.indexOf(v.third);
        const exponent = v.multiplier === 'gold' ? -1 : v.multiplier === 'silver' ? -2 : colors.indexOf(v.multiplier);
        const ohms = significant * 10 ** exponent;
        const error = tolerance[v.tolerance];
        return {ohms, tolerance: error, low: ohms * (1 - error / 100), high: ohms * (1 + error / 100)};
    }

    function resistors(v, locale = 'en') {
        const comma = new Intl.NumberFormat(locale).format(1.5).includes(',');
        const tokens = v.values.trim().split(comma ? /[;\s]+/u : /[,;\s]+/u);
        if (tokens.length < 2 || tokens.length > 100) throw new RangeError();
        const values = tokens.map(token => {
            const number = (comma ? token.replace(',', '.') : token);
            if (!/^\d+(?:\.\d+)?$/u.test(number)) throw new RangeError();
            const value = Number(number);
            if (value <= 0 || value > 1e15) throw new RangeError();
            return value;
        });
        return {series: values.reduce((total, value) => total + value, 0),
            parallel: 1 / values.reduce((total, value) => total + 1 / value, 0), count: values.length};
    }

    function voltageDrop(v) {
        const phase = v.circuit;
        const length = num(v, 'length') / 1000;
        const r = num(v, 'resistance');
        const current = num(v, 'current');
        const pf = num(v, 'pf');
        const nominal = num(v, 'voltage');
        const impedance = phase === 'dc' ? r : r * pf + num(v, 'reactance') * Math.sqrt(1 - pf ** 2);
        const drop = (phase === 'three' ? Math.sqrt(3) : 2) * length * impedance * current;
        if (drop > nominal) throw new RangeError();
        return {drop, percent: 100 * drop / nominal, loadVoltage: nominal - drop};
    }

    function powerFactor(v) {
        const real = num(v, 'real');
        const apparent = num(v, 'apparent');
        if (real > apparent) throw new RangeError();
        const pf = real / apparent;
        return {pf, percent: pf * 100, reactive: Math.sqrt((apparent - real) * (apparent + real)), angle: deg(Math.acos(pf))};
    }

    function sunYield(v) {
        return num(v, 'sun') * (1 - num(v, 'losses') / 100);
    }

    function chargeTime(v) {
        const delta = num(v, 'end') - num(v, 'start');
        if (delta < 0) throw new RangeError();
        const amount = num(v, 'capacity') * delta / 100;
        const netAmps = num(v, 'current') * num(v, 'efficiency') / 100;
        const hours = amount / netAmps;
        return {amount, hours, minutes: hours * 60};
    }

    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        201: paint,
        202: wallpaper,
        203: v => covering(v, num(v, 'tileLength') * num(v, 'tileWidth') / 10000),
        204: v => {
            const purchaseArea = net(num(v, 'length') * num(v, 'width'), num(v, 'excluded')) * factor(v, 'extra');
            const packArea = num(v, 'packArea');
            const packs = ceiling(purchaseArea / packArea);
            return {purchaseArea, packs, purchasedArea: packs * packArea};
        },
        205: concrete,
        206: mortar,
        207: bricks,
        208: stairs,
        209: v => {
            const rise = num(v, 'rise');
            const run = num(v, 'run');
            return {angle: deg(Math.atan2(rise, run)), percent: 100 * rise / run,
                pitch12: 12 * rise / run, slope: Math.hypot(run, rise)};
        },
        210: furniture,
        231: v => ({force: num(v, 'mass') * num(v, 'acceleration')}),
        232: v => ({energy: num(v, 'mass') * num(v, 'speed') ** 2 / 2}),
        233: v => ({energy: num(v, 'mass') * num(v, 'height') * num(v, 'gravity')}),
        234: v => ({momentum: num(v, 'mass') * num(v, 'velocity')}),
        235: v => {
            const change = num(v, 'end') - num(v, 'start');
            return {acceleration: change / num(v, 'time'), change};
        },
        236: v => {
            const g = num(v, 'gravity');
            const height = num(v, 'height');
            return {time: Math.sqrt(2 * height / g), speed: Math.sqrt(2 * g * height)};
        },
        237: ballMotion,
        238: v => {
            const angle = num(v, 'angle');
            const sine = angle === 180 ? 0 : Math.sin(rad(angle));
            return {torque: num(v, 'force') * num(v, 'arm') * sine};
        },
        239: v => {
            const pressure = num(v, 'force') / num(v, 'area');
            return {pressure, kilopascals: pressure / 1000, bar: pressure / 100000};
        },
        240: v => {
            const mass = num(v, 'density') * num(v, 'volume') / 1000;
            return {mass, force: mass * num(v, 'gravity')};
        },
        241: colorBands,
        242: resistors,
        243: voltageDrop,
        244: powerFactor,
        245: v => {
            const wattsPer = {kw: 1000, hp: 745.69987158227, ps: 735.49875};
            const watts = num(v, 'value') * wattsPer[v.unit];
            return {kw: watts / wattsPer.kw, hp: watts / wattsPer.hp, ps: watts / wattsPer.ps};
        },
        246: v => {
            const daily = num(v, 'capacity') * sunYield(v);
            return {daily, monthly: daily * 365 / 12, annual: daily * 365};
        },
        247: v => {
            const ratedKW = num(v, 'panel') / 1000;
            const one = ratedKW * sunYield(v);
            const panels = ceiling(num(v, 'target') / one);
            return {one, panels, capacity: panels * ratedKW, expected: panels * one};
        },
        248: v => {
            const pf = num(v, 'pf');
            const continuous = num(v, 'watts') * factor(v, 'extra');
            const peak = Math.max(num(v, 'watts'), num(v, 'surge')) * factor(v, 'extra');
            return {continuous, continuousVA: continuous / pf, peak, peakVA: peak / pf};
        },
        249: chargeTime,
        250: v => {
            const series = num(v, 'series');
            const parallel = num(v, 'parallel');
            const voltage = num(v, 'voltage') * series;
            const capacity = num(v, 'capacity') * parallel;
            return {voltage, capacity, energy: voltage * capacity, units: series * parallel};
        },
    });
})();
