(() => {
    'use strict';

    const numeric = (value, minimum, maximum, integer = false) => {
        if (typeof value !== 'string' || !value.trim()) throw new RangeError();
        const result = Number(value);
        if (!Number.isFinite(result) || result < minimum || result > maximum || (integer && !Number.isInteger(result))) {
            throw new RangeError();
        }
        return result;
    };
    const integers = (value, min, max) => numeric(value, min, max, true);
    const randomIndex = size => {
        const ceiling = 0x100000000 - (0x100000000 % size);
        const bytes = new Uint32Array(1);
        do globalThis.crypto.getRandomValues(bytes); while (bytes[0] >= ceiling);
        return bytes[0] % size;
    };
    const shuffle = values => {
        for (let position = values.length - 1; position > 0; position--) {
            const selected = randomIndex(position + 1);
            [values[position], values[selected]] = [values[selected], values[position]];
        }
        return values;
    };
    const names = value => {
        const entries = String(value ?? '').split(/\r\n?|\n/u).map(entry => entry.trim()).filter(Boolean);
        if (!entries.length || entries.length > 200) throw new RangeError();
        return entries;
    };
    const passwordSets = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!@#$%^&*_-+=?'];
    const leftOdd = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
    const leftEven = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
    const parity = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
    const ean13 = value => {
        if (!/^\d{12,13}$/u.test(value)) throw new RangeError();
        const data = Array.from(value, Number);
        const sum = data.slice(0, 12).reduce((total, digit, i) => total + digit * (i % 2 ? 3 : 1), 0);
        const check = (10 - sum % 10) % 10;
        if (data.length === 13 && data[12] !== check) throw new RangeError();
        data[12] = check;
        const left = data.slice(1, 7).map((digit, i) => (parity[data[0]][i] === 'L' ? leftOdd : leftEven)[digit]);
        const right = data.slice(7).map(digit => Array.from(leftOdd[digit], bit => bit === '0' ? '1' : '0').join(''));
        return {code: data.join(''), check, graphic: {bars: '101' + left.join('') + '01010' + right.join('') + '101'}};
    };
    function qr(value, correction) {
        const bytes = new TextEncoder().encode(value);
        if (!bytes.length || bytes.length > 900) throw new RangeError();
        const lib = globalThis.qrcodegen ?? (typeof qrcodegen === 'undefined' ? null : qrcodegen);
        if (!lib) throw new RangeError();
        const ecc = {L: lib.QrCode.Ecc.LOW, M: lib.QrCode.Ecc.MEDIUM, Q: lib.QrCode.Ecc.QUARTILE, H: lib.QrCode.Ecc.HIGH}[correction];
        if (!ecc) throw new RangeError();
        const code = lib.QrCode.encodeSegments([lib.QrSegment.makeEci(26), lib.QrSegment.makeBytes(Array.from(bytes))], ecc, 1, 40, -1, false);
        return {
            bytes: bytes.length, modules: code.size,
            graphic: {matrix: Array.from({length: code.size}, (_, y) =>
                Array.from({length: code.size}, (_, x) => code.getModule(x, y)))},
        };
    }
    const clock = (duration, work = 0, rest = 0, cycles = 1) => ({duration, clock: {duration, work, rest, cycles}});
    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        481: v => {
            const minimum = integers(v.minimum, -1e7, 1e7);
            const maximum = integers(v.maximum, minimum, 1e7);
            const count = integers(v.count, 1, 100);
            const span = maximum - minimum + 1;
            const selected = new Set();
            if (v.mode === 'unique' && count > span) throw new RangeError();
            const numbers = Array.from({length: count}, () => {
                let number;
                do number = minimum + randomIndex(span); while (v.mode === 'unique' && selected.has(number));
                selected.add(number);
                return number;
            });
            return {draw: numbers.join(', '), count};
        },
        482: v => {
            const roster = names(v.names);
            const count = integers(v.count, 1, roster.length);
            return {draw: shuffle(roster).slice(0, count).join('\n'), count};
        },
        483: v => {
            const roster = shuffle(names(v.names));
            const count = integers(v.count, 2, roster.length);
            const teams = Array.from({length: count}, () => []);
            roster.forEach((name, index) => teams[index % count].push(name));
            return {draw: teams.map((members, index) => `${index + 1}. ${members.join(', ')}`).join('\n'), count};
        },
        484: v => {
            const length = integers(v.length, 12, 128);
            const groups = v.symbols === 'yes' ? passwordSets : passwordSets.slice(0, 3);
            const pool = groups.join('');
            let password;
            // Resample the complete string so valid strings have equal probability.
            do {
                password = Array.from({length}, () => pool[randomIndex(pool.length)]);
            } while (groups.some(set => !password.some(character => set.includes(character))));
            return {password: password.join(''), length};
        },
        485: v => qr(v.text, v.correction),
        486: v => ean13(String(v.code).trim()),
        487: () => clock(0),
        488: v => {
            const duration = integers(v.minutes, 0, 1440) * 60 + integers(v.seconds, 0, 59);
            if (!duration) throw new RangeError();
            return clock(duration);
        },
        489: v => {
            const work = integers(v.work, 1, 180) * 60;
            const rest = integers(v.rest, 1, 90) * 60;
            const cycles = integers(v.cycles, 1, 20);
            return clock(work * cycles + rest * (cycles - 1), work, rest, cycles);
        },
        490: v => {
            const items = shuffle(names(v.items));
            return {draw: items.map((item, index) => `${index + 1}. ${item}`).join('\n'), count: items.length};
        },
        491: v => {
            const bed = numeric(v.bed, 1, 1440);
            const sleep = numeric(v.sleep, 0, bed);
            return {efficiency: sleep / bed * 100, awake: bed - sleep};
        },
        492: v => {
            const km = integers(v.steps, 0, 1e7) * numeric(v.stride, 1, 300) / 100000;
            return {km, miles: km / 1.609344};
        },
        493: v => {
            const height = numeric(v.height, 40, 260);
            const distance = numeric(v.distance, 0, 100000);
            const stepCount = integers(v.steps, 0, 1000000);
            if ((distance === 0) !== (stepCount === 0)) throw new RangeError();
            const stride = stepCount ? distance * 100 / stepCount : height * numeric(v.factor, 0.1, 1);
            return {stride, full: stride * 2};
        },
        494: v => {
            const sugar = numeric(v.sugar, 0, 100) * numeric(v.volume, 0, 20000) / 100;
            return {sugar, energy: 4 * sugar};
        },
        495: v => {
            const value = numeric(v.value, 0, 1000000);
            return v.unit === 'sodium' ? {sodium: value, salt: value / 400} : {sodium: value * 400, salt: value};
        },
        496: v => {
            const value = numeric(v.value, 0, 10000);
            return v.unit === 'mg' ? {mg: value, mmol: value / 18} : {mg: value * 18, mmol: value};
        },
        497: v => {
            const systolic = numeric(v.systolic, 1, 350);
            const diastolic = numeric(v.diastolic, 1, systolic);
            return {map: (systolic + 2 * diastolic) / 3, pulse: systolic - diastolic};
        },
        498: v => ({
            area: Math.sqrt(numeric(v.height, 30, 275) * numeric(v.weight, 1, 500) / 3600),
        }),
        499: v => {
            const met = numeric(v.met, 1, 30);
            const minutes = numeric(v.minutes, 0, 1440);
            return {intensity: met * minutes, energy: met * 3.5 * numeric(v.weight, 1, 500) * minutes / 200};
        },
        500: v => {
            const total = numeric(v.work, 0, 24) + numeric(v.leisure, 0, 24) + numeric(v.travel, 0, 24);
            const waking = 24 - numeric(v.sleep, 0, 23.99);
            if (total > waking + 1e-9) throw new RangeError();
            return {seated: total, waking, share: 100 * total / waking};
        },
    });
})();
