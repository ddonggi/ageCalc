(() => {
    'use strict';

    const number = (values, key) => Number(values[key]);
    const percent = (values, key) => number(values, key) / 100;
    const total = (values) => values.reduce((sum, value) => sum + value, 0);
    const divide = (a, b) => {
        if (b === 0) throw new RangeError();
        return a / b;
    };

    function numbers(input, locale) {
        const commaDecimal = new Intl.NumberFormat(locale).format(1.1).includes(',');
        const tokens = input.trim().split(commaDecimal ? /[;\s]+/u : /[,;\s]+/u);
        if (tokens.length > 250) throw new RangeError();
        return tokens.map(token => {
            const decimal = commaDecimal ? token.replace(',', '.') : token;
            if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/u.test(decimal)) throw new RangeError();
            const value = Number(decimal);
            if (Math.abs(value) > 1e12) throw new RangeError();
            return value;
        });
    }

    function gcd(a, b) {
        while (b) [a, b] = [b, a % b];
        return Math.abs(a);
    }

    function arithmetic(a, b, operator) {
        switch (operator) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return divide(a, b);
        default: throw new RangeError();
        }
    }

    function fraction(values) {
        const {a, b, c, d} = Object.fromEntries(['a', 'b', 'c', 'd'].map(key => [key, number(values, key)]));
        if (!b || !d) throw new RangeError();
        const denominators = {'+': b * d, '-': b * d, '*': b * d, '/': b * c};
        const numerators = {'+': a * d + b * c, '-': a * d - b * c, '*': a * c, '/': a * d};
        const denominator = denominators[values.operator];
        const numerator = numerators[values.operator];
        const decimal = divide(numerator, denominator);
        const factor = gcd(numerator, denominator) * Math.sign(denominator);
        const simplified = denominator / factor === 1 ? String(numerator / factor) : (numerator / factor) + '/' + (denominator / factor);
        return {simplified, decimal};
    }

    const length = {mm: .001, cm: .01, m: 1, km: 1000, in: .0254, ft: .3048, yd: .9144, mi: 1609.344};
    const mass = {mg: .000001, g: .001, kg: 1, t: 1000, oz: .028349523125, lb: .45359237};
    const volume = {mL: .001, L: 1, 'm³': 1000, tsp: .00492892159375, tbsp: .01478676478125,
        'fl oz': .0295735295625, cup: .2365882365, gal: 3.785411784, 'metric cup': .25};
    const speed = {'m/s': 1, 'km/h': 1 / 3.6, mph: .44704, knot: 1852 / 3600};
    const storage = {B: 1, kB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1024 ** 2, GiB: 1024 ** 3, TiB: 1024 ** 4};
    const time = {ms: .001, s: 1, min: 60, h: 3600, d: 86400, wk: 604800};

    const convert = (factors) => (values) => ({
        converted: number(values, 'amount') * (factors[values.from] / factors[values.to]),
        unit: values.to,
    });

    function temperature(values) {
        const input = number(values, 'amount');
        const celsius = values.from === '°F' ? (input - 32) / 1.8 : values.from === 'K' ? input - 273.15 : input;
        if (celsius < -273.15 - 1e-10) throw new RangeError();
        const output = {'°C': celsius, '°F': celsius * 1.8 + 32, K: celsius + 273.15};
        return {converted: values.from === values.to ? input : Math.round(output[values.to] * 1e9) / 1e9, unit: values.to};
    }

    const primeStatus = {
        ko: ['소수도 합성수도 아님', '소수', '합성수'],
        en: ['Neither prime nor composite', 'Prime', 'Composite'],
        ja: ['素数でも合成数でもない', '素数', '合成数'],
        es: ['Ni primo ni compuesto', 'Primo', 'Compuesto'],
        pt: ['Nem primo nem composto', 'Primo', 'Composto'],
        zh: ['既不是质数也不是合数', '质数', '合数'],
    };

    const revenue = (values) => ({
        estimate: number(values, 'count') * number(values, 'rpm') / 1000,
    });

    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        41: (v) => ({answer: arithmetic(number(v, 'a'), number(v, 'b'), v.operator)}),
        42: fraction,
        43: (v, locale) => {
            const values = numbers(v.values, locale);
            const sum = total(values);
            return {mean: sum / values.length, sum, count: values.length};
        },
        44: (v, locale) => {
            const values = numbers(v.values, locale);
            const weights = numbers(v.weights, locale);
            if (values.length !== weights.length || weights.some(weight => weight < 0)) throw new RangeError();
            const sum = total(weights);
            return {mean: divide(total(values.map((value, i) => value * weights[i])), sum), sum};
        },
        45: (v, locale) => {
            const values = numbers(v.values, locale);
            const mean = total(values) / values.length;
            const variance = divide(total(values.map(value => (value - mean) ** 2)), values.length - Number(v.sample));
            return {deviation: Math.sqrt(variance), variance, mean};
        },
        46: (v) => {
            const value = number(v, 'amount');
            if (value < 0) throw new RangeError();
            const positive = Math.sqrt(value);
            return {positive, negative: positive ? -positive : null};
        },
        47: (v) => {
            const a = number(v, 'a');
            const b = number(v, 'b');
            const common = gcd(a, b);
            return {gcd: common, lcm: common ? Math.abs(a / common * b) : 0};
        },
        48: (v, locale = 'en') => {
            const value = number(v, 'amount');
            const smaller = [];
            const larger = [];
            for (let d = 1; d * d <= value; d += 1) {
                if (value % d !== 0) continue;
                smaller.push(d);
                if (d * d !== value) larger.push(value / d);
            }
            const factors = [...smaller, ...larger.reverse()];
            const classification = primeStatus[locale.split('-')[0]][Math.min(3, factors.length) - 1];
            return {classification, count: factors.length, factors: factors.join(' · ')};
        },
        49: convert(length),
        50: convert(mass),
        51: temperature,
        52: convert(volume),
        53: convert(speed),
        54: convert(storage),
        55: convert(time),
        76: (v) => {
            const kmL = divide(number(v, 'distance'), number(v, 'fuel'));
            return {economy: kmL, consumption: divide(100, kmL), mpg: kmL * 3.785411784 / 1.609344};
        },
        77: (v) => {
            const liters = divide(number(v, 'distance') * Number(v.trips), number(v, 'economy'));
            return {cost: liters * number(v, 'price'), fuel: liters};
        },
        78: (v) => {
            const difference = percent(v, 'end') - percent(v, 'start');
            if (difference < 0) throw new RangeError();
            const stored = number(v, 'capacity') * difference;
            const billed = divide(stored, percent(v, 'efficiency'));
            return {stored, billed, cost: billed * number(v, 'price') + number(v, 'fee')};
        },
        81: (v) => {
            const purchase = number(v, 'purchase');
            const rate = percent(v, 'rate');
            const years = number(v, 'years');
            const residual = purchase * (1 - rate) ** years;
            return {residual, loss: purchase - residual};
        },
        82: (v) => {
            const principal = number(v, 'price') - number(v, 'deposit');
            if (principal < 0) throw new RangeError();
            const rate = percent(v, 'rate') / 12;
            const months = number(v, 'months');
            const payment = rate === 0 ? principal / months : principal * rate / -Math.expm1(-months * Math.log1p(rate));
            return {monthly: payment, interest: Math.max(0, payment * months - principal), total: payment * months + number(v, 'deposit')};
        },
        83: (v) => {
            const fuel = divide(number(v, 'distance'), number(v, 'economy')) * number(v, 'price');
            const totalCost = fuel + number(v, 'tolls') + number(v, 'parking');
            return {fuel, total: totalCost, share: divide(totalCost, number(v, 'people'))};
        },
        84: (v) => {
            const people = number(v, 'people');
            const totalCost = (number(v, 'transport') + number(v, 'food') * number(v, 'days')) * people
                + number(v, 'lodging') * number(v, 'nights') + number(v, 'extras');
            return {total: totalCost, share: divide(totalCost, people), daily: divide(totalCost, number(v, 'days'))};
        },
        85: (v) => {
            const converted = number(v, 'amount') * number(v, 'rate');
            const network = converted * percent(v, 'network');
            const issuer = (converted + network * Number(v.compound)) * percent(v, 'issuer');
            const fees = network + issuer + number(v, 'flat');
            return {converted, fees, total: converted + fees};
        },
        86: (v) => {
            const scale = 10 ** number(v, 'decimals');
            const scaled = Math.round(number(v, 'amount') * scale);
            const people = number(v, 'people');
            const lower = Math.floor(scaled / people);
            const higherCount = scaled % people;
            return {lower: lower / scale, higher: higherCount ? (lower + 1) / scale : null, higherCount};
        },
        87: (v) => {
            const basis = number(v, 'basis');
            const unitA = divide(number(v, 'a'), number(v, 'quantityA')) * basis;
            const unitB = divide(number(v, 'b'), number(v, 'quantityB')) * basis;
            return {unitA, unitB, difference: Math.abs(unitA - unitB)};
        },
        88: (v) => {
            const remaining = (1 - percent(v, 'first')) * (1 - percent(v, 'second'));
            const price = number(v, 'price');
            return {price: price * remaining, saved: price * (1 - remaining), rate: 100 * (1 - remaining)};
        },
        89: (v) => {
            const amount = number(v, 'price');
            const percentage = typeof module === 'undefined' ? globalThis.percent : require('./finance-math.js').percent;
            const original = percentage('original', amount, number(v, 'rate'));
            return {original, saved: original - amount};
        },
        90: (v) => {
            const price = number(v, 'price');
            const fixed = price >= number(v, 'fixedMin') ? Math.min(price, number(v, 'fixed')) : 0;
            const percentage = price >= number(v, 'rateMin') ? Math.min(price * percent(v, 'rate'), number(v, 'cap')) : 0;
            return {fixedPrice: price - fixed, ratePrice: price - percentage, difference: Math.abs(fixed - percentage)};
        },
        95: (v) => {
            const spend = total(['housing', 'bills', 'food', 'transport', 'other'].map(key => number(v, key)));
            const balance = number(v, 'income') - spend;
            return {spend, balance, afterSavings: balance - number(v, 'savings')};
        },
        96: revenue,
        97: revenue,
        98: (v) => {
            const seconds = number(v, 'minutes') * 60;
            const bytes = (number(v, 'video') * 1e6 + number(v, 'audio') * 1e3) * seconds / 8;
            return {gb: bytes / 1e9, gib: bytes / 1024 ** 3};
        },
        99: (v) => {
            const bytes = number(v, 'amount') * storage[v.unit];
            const seconds = divide(bytes * 8, number(v, 'speed') * 1e6 * percent(v, 'efficiency'));
            return {seconds, minutes: seconds / 60, hours: seconds / 3600};
        },
        100: (v) => {
            const width = number(v, 'width');
            const height = number(v, 'height');
            const common = gcd(width, height);
            const target = number(v, 'target');
            return {ratio: (width / common) + ':' + (height / common), decimal: divide(width, height), height: Math.round(target * height / width)};
        },
    });
})();
