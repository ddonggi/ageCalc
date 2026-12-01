(() => {
    'use strict';
    const n = (v, key) => Number(v[key]);
    const ratio = (v, key) => n(v, key) / 100;
    const fail = () => { throw new RangeError(); };
    const kgForce = 9.80665;
    const poundForce = .45359237 * kgForce;
    const foot = .3048;
    const usGallon = 231 * .0254 ** 3 * 1000;
    const ukGallon = 4.54609;
    const mile = 1609.344;
    const troyOunce = .06479891 * 480;

    const factors = {
        301: {Pa: 1, kPa: 1000, MPa: 1e6, bar: 100000, atm: 101325, psi: poundForce / .0254 ** 2, Torr: 101325 / 760},
        302: {J: 1, kJ: 1000, 'kcal (th)': 4184, 'kcal (IT)': 4186.8, Wh: 3600, kWh: 3600000, 'BTU (IT)': 1055.05585262},
        303: {'°': Math.PI / 180, rad: 1, gon: Math.PI / 200, turn: 2 * Math.PI, 'arcmin': Math.PI / 10800},
        304: {Hz: 1, kHz: 1000, MHz: 1000000, GHz: 1e9, THz: 1e12},
        305: {'N·m': 1, 'kgf·m': kgForce, 'lbf·ft': poundForce * foot, 'lbf·in': poundForce * .0254},
        307: {'L/min': 1, 'L/s': 60, 'm³/h': 1000 / 60, 'US gal/min': usGallon, 'Imp gal/min': ukGallon},
        308: {g: 1, kg: 1000, don: 3.75, 'oz t': troyOunce},
        309: {'%': .01, ppm: 1e-6, ppb: 1e-9, ppt: 1e-12, fraction: 1},
        310: {lx: 1, fc: 1 / foot ** 2, ph: 10000},
    };

    const convert = (v, units) => ({answer: n(v, 'value') * units[v.from] / units[v.to], unit: v.to});

    function fuel(v) {
        const value = n(v, 'value');
        const lengthPerLiter = {'km/L': value, 'L/100 km': 100 / value,
            'mpg (US)': value * mile / usGallon / 1000, 'mpg (Imp)': value * mile / ukGallon / 1000}[v.from];
        const results = {'km/L': lengthPerLiter, 'L/100 km': 100 / lengthPerLiter,
            'mpg (US)': lengthPerLiter * usGallon * 1000 / mile, 'mpg (Imp)': lengthPerLiter * ukGallon * 1000 / mile};
        return {answer: results[v.to], unit: v.to};
    }

    function ceil(value) {
        return Math.ceil(value - 4 * Number.EPSILON * Math.max(1, Math.abs(value)));
    }

    function floor(value) {
        return Math.floor(value + 4 * Number.EPSILON * Math.max(1, Math.abs(value)));
    }

    function fabric(v) {
        const width = n(v, 'width') + 2 * n(v, 'seam');
        const length = n(v, 'length') + 2 * n(v, 'seam');
        const across = floor(n(v, 'fabric') / width);
        if (!across) fail();
        const rows = ceil(n(v, 'pieces') / across);
        const total = rows * length * (1 + ratio(v, 'extra'));
        return {across, rows, meters: total / 100, yards: total / 91.44};
    }

    function curtain(v) {
        const cutWidth = n(v, 'fabric') - n(v, 'side');
        if (cutWidth <= 0) fail();
        const panels = ceil(n(v, 'rod') * n(v, 'fullness') / cutWidth);
        const drop = n(v, 'drop') + n(v, 'hem');
        const repeat = n(v, 'repeat');
        const length = repeat ? ceil(drop / repeat) * repeat : drop;
        return {panels, length, meters: panels * length / 100, yards: panels * length / 91.44};
    }

    function playlist(v) {
        const tracks = v.tracks.trim().split(/[\s,;]+/);
        if (tracks.length > 200) fail();
        const duration = tracks.reduce((total, track) => {
            const matches = /^(?:(\d{1,4}):)?(\d{1,5}):([0-5]\d)$/u.exec(track);
            if (!matches || (matches[1] && Number(matches[2]) >= 60)) fail();
            return total + Number(matches[1] || 0) * 3600 + Number(matches[2]) * 60 + Number(matches[3]);
        }, 0);
        const total = duration + (tracks.length - 1) * n(v, 'gap');
        const clock = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60].map(x=>String(x).padStart(2,'0')).join(':');
        return {clock, minutes: total / 60, count: tracks.length};
    }

    const noteIndex = {C:0, D:2, E:4, F:5, G:7, A:9, B:11};
    const names = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
    function pitch(v) {
        const reference = n(v, 'reference');
        if (v.mode === 'frequency') {
            const raw = 69 + 12 * Math.log2(n(v, 'frequency') / reference);
            const key = Math.round(raw);
            const name = names[(key % 12 + 12) % 12] + (Math.floor(key / 12) - 1);
            return {nearest: name, cents: 100 * (raw - key), frequency: reference * 2 ** ((key - 69) / 12)};
        }
        const m = /^([A-Ga-g])([#b♯♭]?)(-?\d{1,2})$/.exec(v.note.trim());
        if (!m) fail();
        const alteration = m[2] === '#' || m[2] === '♯' ? 1 : m[2] ? -1 : 0;
        const octave = Number(m[3]);
        if (octave < -1 || octave > 10) fail();
        const key = 12 * (octave + 1) + noteIndex[m[1].toUpperCase()] + alteration;
        return {frequency: reference * 2 ** ((key - 69) / 12), midi: key >= 0 && key <= 127 ? key : null};
    }

    function impedance(v, locale = 'en') {
        const decimalComma = new Intl.NumberFormat(locale).format(1.5).includes(',');
        const units = v.values.trim().split(/[\s;]+/).map(value => Number(decimalComma ? value.replace(',', '.') : value));
        if (units.length > 40 || units.some(u=>!Number.isFinite(u) || u <= 0 || u > 1e6)) fail();
        return {series: units.reduce((a,b)=>a+b,0), parallel: 1 / units.reduce((a,b)=>a+1/b,0)};
    }

    globalThis.AgeCalc100 ??= {};
    for (const [id, units] of Object.entries(factors)) globalThis.AgeCalc100[id] = v => convert(v, units);
    Object.assign(globalThis.AgeCalc100, {
        306: fuel,
        381(v) {
            const weight = n(v, 'area') / n(v, 'sampleArea') * n(v, 'sampleWeight') * (1 + ratio(v, 'extra'));
            return {weight, length: weight * n(v, 'ballLength') / n(v, 'ballWeight'), balls: ceil(weight / n(v, 'ballWeight'))};
        },
        382(v) {
            const width = n(v, 'stitches') / n(v, 'sampleWidth');
            const height = n(v, 'rows') / n(v, 'sampleHeight');
            return {stitches: Math.round(width * n(v, 'targetWidth')), rows: Math.round(height * n(v, 'targetHeight')), stitches10: width * 10, rows10: height * 10};
        },
        383: fabric,
        384: curtain,
        385(v) {
            const material = n(v, 'grams') / 1000 * n(v, 'kgCost');
            const energy = n(v, 'watts') / 1000 * n(v, 'hours') * n(v, 'powerCost');
            const cost = material + energy + n(v, 'fixed');
            return {material, energy, cost, each: cost / n(v, 'pieces')};
        },
        386(v) {
            const area = Math.PI * (n(v, 'diameter') / 2) ** 2;
            const gramsPerMeter = area * n(v, 'density');
            return {answer: v.mode === 'weight' ? n(v, 'amount') * gramsPerMeter : n(v, 'amount') / gramsPerMeter,
                unit: v.mode === 'weight' ? 'g' : 'm', gramsPerMeter};
        },
        387(v) {
            const fill = n(v, 'volume') * n(v, 'density') * n(v, 'jars') * (1 + ratio(v, 'extra'));
            return {wax: fill / (1 + ratio(v, 'load')), fragrance: fill * ratio(v, 'load') / (1 + ratio(v, 'load')), total: fill};
        },
        388(v) {
            const wax = n(v, 'wax');
            const fragrance = wax * ratio(v, 'ratio');
            return {fragrance, total: wax + fragrance, mixShare: 100 * fragrance / (wax + fragrance)};
        },
        389(v) {
            const scale = n(v, 'scale');
            const amount = n(v, 'length');
            return {answer: v.mode === 'actual' ? amount * scale : amount / scale};
        },
        390(v) {
            const hours = n(v, 'pieces') / n(v, 'pace') * n(v, 'difficulty') + n(v, 'sorting') / 60;
            return {hours, days: ceil(hours / n(v, 'daily'))};
        },
        391(v) {
            const answer = 60000 / n(v, 'value');
            return {answer, unit: v.mode === 'bpm' ? 'ms' : 'BPM'};
        },
        392: playlist,
        393(v) {
            const length = 60000 / n(v, 'bpm') * 4 / n(v, 'note') * Number(v.style);
            return {milliseconds: length, total: length * n(v, 'count') / 1000};
        },
        394: pitch,
        395(v) {
            const speed = 331.3 + .606 * n(v, 'temperature');
            const delta = n(v, 'far') - n(v, 'near');
            if (delta < 0) fail();
            return {delay: delta / speed * 1000, speed, distance: delta};
        },
        396(v) {
            const bitrate = n(v, 'rate') * n(v, 'bits') * n(v, 'channels');
            const bytes = bitrate / 8 * n(v, 'seconds');
            return {bytes, megabytes: bytes / 1e6, mebibytes: bytes / 2**20, bitrate: bitrate / 1000};
        },
        397(v) {
            const kbps = n(v, 'megabytes') * 8000 / n(v, 'seconds');
            return {average: kbps};
        },
        398(v) {
            const factor = 2 ** ((n(v, 'semitones') + n(v,'cents') / 100) / 12);
            return {frequency: n(v, 'original') * factor, factor, change: (factor - 1) * 100};
        },
        399(v) {
            const force = n(v, 'mass') / 1000 * (2 * n(v, 'length') / 100 * n(v, 'frequency')) ** 2;
            return {force, pounds: force / poundForce, kilograms: force / kgForce};
        },
        400: impedance,
    });
})();
