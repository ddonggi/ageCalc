(() => {
    'use strict';

    const num = (values, field) => Number(values[field]);
    const percent = (values, field) => num(values, field) / 100;
    const sum = (values) => values.reduce((total, value) => total + value, 0);
    const fail = () => { throw new RangeError(); };

    function list(input, locale = 'en') {
        const decimalComma = new Intl.NumberFormat(locale).format(1.5).includes(',');
        const parts = input.trim().split(decimalComma ? /[;\s]+/u : /[,;\s]+/u);
        if (parts.length > 500) fail();
        return parts.map(part => {
            const decimal = decimalComma ? part.replace(',', '.') : part;
            if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/u.test(decimal)) fail();
            const value = Number(decimal);
            if (Math.abs(value) > 1e12) fail();
            return value;
        });
    }

    function countArrange(n, k, combinations) {
        if (!Number.isInteger(n) || !Number.isInteger(k) || k < 0 || k > n || n > 1000) fail();
        const slots = combinations ? Math.min(k, n - k) : k;
        let result = 1n;
        for (let index = 1; index <= slots; index += 1) {
            result *= BigInt(n - index + 1);
            if (combinations) result /= BigInt(index);
        }
        return result;
    }

    function quadratic(v) {
        const a = num(v, 'a');
        const b = num(v, 'b');
        const c = num(v, 'c');
        if (!a) {
            if (b) return {root: -c / b};
            return {count: c ? 0 : '∞'};
        }
        const discriminant = b * b - 4 * a * c;
        if (discriminant < 0) {
            return {discriminant, real: -b / (2 * a), imaginary: Math.sqrt(-discriminant) / (2 * Math.abs(a))};
        }
        if (discriminant === 0) return {discriminant, root: -b / (2 * a)};
        const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(discriminant)) / 2;
        return {discriminant, root: q / a, second: c / q};
    }

    function hexToRgb(v) {
        if (v.mode === 'rgb') {
            const parts = v.hex.trim().split(/[\s,]+/u);
            if (parts.length !== 3 || parts.some(channel => !/^\d{1,3}$/u.test(channel) || Number(channel) > 255)) fail();
            return {hex: '#' + parts.map(channel => Number(channel).toString(16).padStart(2, '0')).join('').toUpperCase()};
        }
        let code = v.hex.trim().replace(/^#/, '');
        if (![3, 4, 6, 8].includes(code.length) || !/^[0-9a-f]+$/i.test(code)) fail();
        if (code.length < 5) code = Array.from(code, (digit) => digit.repeat(2)).join('');
        const [red, green, blue, alpha] = code.match(/../g).map(channel => parseInt(channel, 16));
        const opacity = alpha == null ? 1 : alpha / 255;
        return {red, green, blue, alpha: opacity * 100, css: opacity === 1 ? `rgb(${red} ${green} ${blue})` :
            `rgb(${red} ${green} ${blue} / ${Number(opacity.toFixed(4))})`};
    }

    function hslToRgb(v) {
        const hue = (num(v, 'hue') % 360 + 360) % 360;
        const saturation = percent(v, 'saturation');
        const lightness = percent(v, 'lightness');
        const amplitude = saturation * Math.min(lightness, 1 - lightness);
        function channel(offset) {
            const angle = (offset + hue / 30) % 12;
            return Math.round(255 * (lightness - amplitude * Math.max(-1, Math.min(angle - 3, 9 - angle, 1))));
        }
        const [red, green, blue] = [0, 8, 4].map(channel);
        const hex = '#' + [red, green, blue].map(value => value.toString(16).padStart(2, '0')).join('').toUpperCase();
        return {red, green, blue, hex};
    }

    const speed = {bps: 1, kbps: 1e3, Mbps: 1e6, Gbps: 1e9, 'kB/s': 8e3, 'MB/s': 8e6, 'GB/s': 8e9, 'MiB/s': 8 * 1024 ** 2};

    function timestamp(v) {
        const input = v.time.trim();
        let millis;
        if (v.mode === 'iso') {
            // Require an explicit offset and reject calendar rollover.
            const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u.exec(input);
            if (!match) fail();
            const [, year, month, day] = match.map(Number);
            const calendar = new Date(0);
            calendar.setUTCFullYear(year, month - 1, day);
            if (calendar.getUTCMonth() !== month - 1 || calendar.getUTCDate() !== day) fail();
            if (Number(match[4]) > 23) fail();
            millis = Date.parse(input);
        } else {
            if (!/^[+-]?\d+$/u.test(input)) fail();
            millis = Number(input) * (v.mode === 'ms' ? 1 : 1000);
        }
        const date = new Date(millis);
        if (!Number.isFinite(date.valueOf())) fail();
        return {seconds: millis / 1000, milliseconds: millis, date: date.toISOString()};
    }

    function coding(v) {
        if (v.mode === 'encode') {
            const bytes = new TextEncoder().encode(v.input);
            return {output: btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))};
        }
        const base64 = v.input.replace(/[\t\r\n ]/g, '');
        if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/u.test(base64)) fail();
        try {
            const bytes = Uint8Array.from(atob(base64), letter => letter.charCodeAt(0));
            return {output: new TextDecoder('utf-8', {fatal: true}).decode(bytes)};
        } catch {
            return fail();
        }
    }

    function recipe(v, locale = 'en') {
        const localeFormat = new Intl.NumberFormat(locale, {maximumFractionDigits: 6});
        const multiple = num(v, 'target') / num(v, 'base');
        const lines = v.ingredients.trim().split(/\r?\n/u).filter(line => line.trim());
        if (!lines.length || lines.length > 40) fail();
        const scaled = lines.map(line => {
            const match = /^\s*((?:\d+\s+)?\d+\/\d+|\d+(?:[.,]\d+)?)\s+(.+)$/u.exec(line);
            if (!match) fail();
            const [, quantity, ingredient] = match;
            const parts = quantity.split(/\s+/u);
            const fraction = parts.at(-1).split('/');
            const value = fraction.length === 1 ? Number(quantity.replace(',', '.')) :
                Number(parts.length > 1 ? parts[0] : 0) + Number(fraction[0]) / Number(fraction[1]);
            if (!Number.isFinite(value) || value > 1e9) fail();
            return `${localeFormat.format(value * multiple)} ${ingredient}`;
        });
        return {multiple, ingredients: scaled.join('\n')};
    }

    const mass = {g: 1, kg: 1000};

    function cooking(v) {
        const volume = {mL: 1, L: 1000, tsp: 5, tbsp: 15, 'US cup': 236.5882365,
            'metric cup': 250, 'paper cup': num(v, 'cup')};
        const density = num(v, 'density');
        const amount = num(v, 'amount');
        if (v.from in mass && v.to in mass) return {converted: amount * mass[v.from] / mass[v.to], unit: v.to};
        if (v.from in volume && v.to in volume) return {converted: amount * volume[v.from] / volume[v.to], unit: v.to};
        if (density <= 0) fail();
        const converted = v.from in mass ? amount * mass[v.from] / (density * volume[v.to]) :
            amount * volume[v.from] * density / mass[v.to];
        return {converted, unit: v.to};
    }

    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        151: (v, locale) => {
            const data = list(v.values, locale);
            const target = list(v.score, locale);
            if (target.length !== 1) fail();
            const below = data.filter(value => value < target[0]).length;
            const tied = data.filter(value => value === target[0]).length;
            const rank = 100 * (below + tied / 2) / data.length;
            return {rank, top: 100 - rank, below, tied};
        },
        152: (v, locale) => {
            const data = list(v.values, locale).sort((a, b) => a - b);
            const middle = Math.floor(data.length / 2);
            return {median: data.length % 2 ? data[middle] : (data[middle - 1] + data[middle]) / 2, count: data.length};
        },
        153: (v, locale) => {
            const frequencies = new Map();
            for (const value of list(v.values, locale)) frequencies.set(value, (frequencies.get(value) ?? 0) + 1);
            const frequency = Math.max(...frequencies.values());
            if (frequency === 1) return {count: 0, frequency};
            const modes = [...frequencies.keys()].filter(value => frequencies.get(value) === frequency).sort((a, b) => a - b);
            const fmt = new Intl.NumberFormat(locale);
            return {modes: modes.map(value => fmt.format(value)).join(' · '), count: modes.length, frequency};
        },
        154: (v) => {
            const n = num(v, 'trials');
            const k = num(v, 'successes');
            const p = percent(v, 'success');
            if (k > n) fail();
            const exact = p === 0 ? Number(k === 0) : p === 1 ? Number(k === n) :
                Math.exp(Math.log(Number(countArrange(n, k, true))) + k * Math.log(p) + (n - k) * Math.log1p(-p));
            return {exact: 100 * Math.min(1, exact), any: -100 * Math.expm1(n * Math.log1p(-p)), mean: n * p};
        },
        155: (v, locale) => {
            const n = num(v, 'n');
            const r = num(v, 'r');
            const fmt = new Intl.NumberFormat(locale);
            return {permutations: fmt.format(countArrange(n, r, false)), combinations: fmt.format(countArrange(n, r, true))};
        },
        156: quadratic,
        157: (v) => ({area: num(v, 'base') * num(v, 'height') / 2}),
        158: (v) => {
            const radius = num(v, 'size') / (v.measure === 'diameter' ? 2 : 1);
            return {area: Math.PI * radius ** 2, circumference: 2 * Math.PI * radius, radius};
        },
        159: (v) => {
            const a = num(v, 'a');
            const b = num(v, 'b');
            if (v.mode === 'mass') return {mass: a * b};
            return v.mode === 'volume' ? {volume: a / b} : {density: a / b};
        },
        160: (v) => {
            const a = num(v, 'a');
            const b = num(v, 'b');
            if (v.mode === 'vi') return {voltage: a, current: b, resistance: a / b, power: a * b};
            if (v.mode === 'vr') return {voltage: a, resistance: b, current: a / b, power: a * a / b};
            return {current: a, resistance: b, voltage: a * b, power: a * a * b};
        },
        181: hexToRgb,
        182: hslToRgb,
        183: (v) => {
            const pixels = num(v, 'width') * num(v, 'height');
            const bytes = Math.ceil(num(v, 'width') * num(v, 'bits') / 8) * num(v, 'height');
            return {pixels, bytes, mib: bytes / 1024 ** 2};
        },
        184: (v) => {
            const ppi = num(v, 'pixels') / (num(v, 'centimeters') / 2.54);
            const wanted = num(v, 'target');
            return {ppi, dots: Math.round(wanted * num(v, 'centimeters') / 2.54), print: num(v, 'pixels') / wanted * 2.54};
        },
        185: (v) => {
            const amount = num(v, 'value');
            const ppi = num(v, 'resolution');
            if (v.unit === 'px') return {inches: amount / ppi, centimeters: amount / ppi * 2.54};
            const inch = v.unit === 'cm' ? amount / 2.54 : amount;
            return {pixels: inch * ppi, inches: inch, centimeters: inch * 2.54};
        },
        186: (v) => {
            const bits = num(v, 'amount') * speed[v.from];
            return {converted: bits / speed[v.to], unit: v.to, mbps: bits / 1e6, mbs: bits / 8e6};
        },
        187: (v) => {
            const bytesSec = num(v, 'requests') * num(v, 'payload') * 1000;
            const megabits = bytesSec * 8 / 1e6;
            return {average: megabits, peak: megabits * num(v, 'peak'), traffic: bytesSec * 86400 * num(v, 'days') / 1e12};
        },
        188: (v) => {
            const calls = num(v, 'calls');
            const incoming = calls * num(v, 'input') / 1e6 * num(v, 'inputRate');
            const outgoing = calls * num(v, 'output') / 1e6 * num(v, 'outputRate');
            const fixed = calls / 1000 * num(v, 'requestRate');
            return {input: incoming, output: outgoing, requests: fixed, total: incoming + outgoing + fixed};
        },
        189: timestamp,
        190: coding,
        192: (v) => {
            const volume = num(v, 'length') * num(v, 'width') * num(v, 'height') / num(v, 'divisor');
            const charge = Math.max(volume, num(v, 'actual'));
            const increment = num(v, 'increment');
            return {volume, charge, rounded: increment ? Math.ceil(charge / increment - 1e-12) * increment : charge};
        },
        194: (v) => {
            const gifts = num(v, 'gifts');
            const costs = num(v, 'costs');
            const share = percent(v, 'share');
            return {net: gifts - costs, first: (gifts - costs) * share, second: (gifts - costs) * (1 - share)};
        },
        195: (v) => {
            const meals = num(v, 'guests') * num(v, 'meal');
            const base = meals + sum(['venue', 'outfits', 'photos', 'other'].map(key => num(v, key)));
            const reserve = base * percent(v, 'reserve');
            return {meals, reserve, total: base + reserve, balance: num(v, 'budget') - base - reserve};
        },
        196: recipe,
        197: cooking,
        200: (v) => {
            const nominal = num(v, 'capacity') * num(v, 'voltage') / 1000;
            const usable = nominal * percent(v, 'efficiency');
            const runtime = usable / num(v, 'load');
            return {nominal, usable, runtime, minutes: runtime * 60};
        },
    });
})();
