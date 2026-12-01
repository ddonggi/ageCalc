(() => {
    'use strict';

    const invalid = () => { throw new RangeError(); };
    const number = (v, key) => Number(v[key]);
    const gasConstant = 8.31446261815324; // kPa·L/(mol·K)
    const mmPerInch = 25.4;
    const baseWeights = {
        H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011, N: 14.007, O: 15.999,
        F: 18.998, Ne: 20.180, Na: 22.990, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06,
        Cl: 35.45, Ar: 39.95, K: 39.098, Ca: 40.078, Sc: 44.956, Ti: 47.867, V: 50.942, Cr: 51.996,
        Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, Ga: 69.723, Ge: 72.630,
        As: 74.922, Se: 78.971, Br: 79.904, Kr: 83.798, Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.222,
        Nb: 92.906, Mo: 95.95, Ru: 101.07, Rh: 102.91, Pd: 106.42, Ag: 107.87, Cd: 112.41, In: 114.82,
        Sn: 118.71, Sb: 121.76, Te: 127.60, I: 126.90, Xe: 131.29, Cs: 132.91, Ba: 137.33, La: 138.91,
        Ce: 140.12, Pr: 140.91, Nd: 144.24, Sm: 150.36, Eu: 151.96, Gd: 157.25, Tb: 158.93, Dy: 162.50,
        Ho: 164.93, Er: 167.26, Tm: 168.93, Yb: 173.05, Lu: 174.97, Hf: 178.49, Ta: 180.95, W: 183.84,
        Re: 186.21, Os: 190.23, Ir: 192.22, Pt: 195.08, Au: 196.97, Hg: 200.59, Tl: 204.38, Pb: 207.2, Bi: 208.98,
    };
    const normalizedFormula = (source) => source.replace(/[₀-₉]/gu, (digit) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(digit))).trim();

    function atomCount(source) {
        const formula = normalizedFormula(source);
        if (formula.length > 96) invalid();
        const atoms = new Map();

        function add(target, atom, count) {
            target.set(atom, (target.get(atom) ?? 0n) + count);
            if (target.get(atom) > 1000000000n) invalid();
        }

        formula.split(/[·⋅.]/u).forEach((part, index) => {
            const pieces = part.match(/[A-Z][a-z]?|\d+|[()[\]]/gu);
            if (!pieces || pieces.join('') !== part) invalid();
            let pos = 0;

            function multiplicity() {
                if (!/^\d+$/u.test(pieces[pos] ?? '')) return 1n;
                const raw = pieces[pos++];
                if (!/^[1-9]\d{0,2}$/u.test(raw)) invalid();
                return BigInt(raw);
            }

            function group(close, depth) {
                if (depth > 5) invalid();
                const counts = new Map();
                while (pos < pieces.length && pieces[pos] !== close) {
                    const token = pieces[pos++];
                    if (token === '(' || token === '[') {
                        const cluster = group(token === '(' ? ')' : ']', depth + 1);
                        const scale = multiplicity();
                        for (const [atom, count] of cluster) add(counts, atom, count * scale);
                    } else {
                        if (!Object.hasOwn(baseWeights, token)) invalid();
                        add(counts, token, multiplicity());
                    }
                }
                if (!counts.size || (close && pieces[pos++] !== close)) invalid();
                return counts;
            }

            const hydrateScale = index ? multiplicity() : 1n;
            for (const [atom, count] of group(null, 0)) add(atoms, atom, count * hydrateScale);
        });
        return atoms;
    }

    const abs = (value) => value < 0n ? -value : value;
    function gcd(a, b) {
        a = abs(a);
        b = abs(b);
        while (b) [a, b] = [b, a % b];
        return a;
    }

    function balance(input) {
        if (input.length > 200) invalid();
        const sides = input.split(/->|→|=/u);
        if (sides.length !== 2) invalid();
        const [left, right] = sides.map((side) => side.split('+').map(normalizedFormula));
        const names = [...left, ...right];
        if (names.length < 2 || names.length > 8 || new Set(names).size !== names.length) invalid();
        const materials = names.map(atomCount);
        const elements = [...new Set(materials.flatMap((material) => [...material.keys()]))];
        const matrix = elements.map((atom) => materials.map((material, col) =>
            (material.get(atom) ?? 0n) * (col < left.length ? 1n : -1n)));
        const pivots = [];
        for (let col = 0; col < names.length && pivots.length < matrix.length; col += 1) {
            const pivot = pivots.length;
            const row = matrix.findIndex((values, index) => index >= pivot && values[col] !== 0n);
            if (row === -1) continue;
            [matrix[pivot], matrix[row]] = [matrix[row], matrix[pivot]];
            for (let other = 0; other < matrix.length; other += 1) {
                const factor = matrix[other][col];
                if (other === pivot || factor === 0n) continue;
                const next = matrix[other].map((value, index) => matrix[pivot][col] * value - factor * matrix[pivot][index]);
                const scale = next.reduce(gcd, 0n) || 1n;
                matrix[other] = next.map((value) => value / scale);
            }
            pivots.push(col);
        }
        if (pivots.length !== names.length - 1) invalid();
        const free = names.findIndex((_, col) => !pivots.includes(col));
        const commonDenominator = pivots.reduce((lcm, col, row) => {
            const divisor = abs(matrix[row][col]);
            return lcm / gcd(lcm, divisor) * divisor;
        }, 1n);
        const coefficients = names.map((_, col) => {
            if (col === free) return commonDenominator;
            const row = pivots.indexOf(col);
            return -commonDenominator * matrix[row][free] / matrix[row][col];
        });
        if (coefficients.some((value) => value <= 0n)) invalid();
        const divisor = coefficients.reduce(gcd, 0n);
        const minimal = coefficients.map((value) => value / divisor);
        const terms = names.map((formula, index) => minimal[index] === 1n ? formula : `${minimal[index]} ${formula}`);
        return {
            equation: `${terms.slice(0, left.length).join(' + ')} → ${terms.slice(left.length).join(' + ')}`,
            coefficients: minimal.join(' : '),
        };
    }

    function tireDiameter(size) {
        const match = size.trim().match(/^(?:P|LT)?\s*(\d{3})\s*\/\s*(\d{2})\s*R\s*(\d{2}(?:\.\d)?)$/iu);
        if (!match) invalid();
        const [, width, aspect, rim] = match.map(Number);
        if (width < 85 || width > 500 || aspect < 15 || rim < 8 || rim > 35) invalid();
        return rim * mmPerInch + 2 * width * aspect / 100;
    }

    const cubicCentimetres = (bore, stroke) => Math.PI * bore ** 2 * stroke / 4000;
    const unitPower = {kw: 1, hp: 0.7456998715822702, ps: 0.73549875};

    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        331: (v) => {
            const moles = number(v, 'mass') / number(v, 'molarMass');
            return {moles, molarity: moles / number(v, 'volume')};
        },
        332: (v) => {
            const concentration = number(v, 'initial');
            const target = number(v, 'target');
            const total = number(v, 'volume');
            if (target > concentration) invalid();
            const stock = total * target / concentration;
            return {factor: concentration / target, stock, added: total - stock};
        },
        333: (v) => {
            const counts = [...atomCount(v.formula)];
            return {
                mass: counts.reduce((sum, [element, count]) => sum + baseWeights[element] * Number(count), 0),
                composition: counts.map(([element, count]) => `${element}: ${count}`).join(' · '),
            };
        },
        334: (v) => {
            const amount = number(v, 'amount');
            const mass = number(v, 'molarMass');
            return v.direction === 'mass' ? {grams: amount * mass} : {moles: amount / mass};
        },
        335: (v) => {
            const pressure = number(v, 'pressure');
            const volume = number(v, 'volume');
            const amount = number(v, 'amount');
            const temperature = number(v, 'temperature');
            const inputs = {p: pressure, v: volume, n: amount, t: temperature};
            if (!Object.hasOwn(inputs, v.solve) ||
                Object.entries(inputs).some(([key, value]) => key !== v.solve && !(value > 0))) invalid();
            switch (v.solve) {
            case 'p': return {pressure: amount * gasConstant * temperature / volume};
            case 'v': return {volume: amount * gasConstant * temperature / pressure};
            case 'n': return {amount: pressure * volume / (gasConstant * temperature)};
            case 't': return {temperature: pressure * volume / (amount * gasConstant)};
            default: return invalid();
            }
        },
        336: (v) => {
            const value = number(v, 'concentration');
            const ph = v.ion === 'oh' ? 14 + Math.log10(value) : -Math.log10(value);
            return {ph, poh: 14 - ph, h: 10 ** (-ph), oh: 10 ** (ph - 14)};
        },
        337: (v) => balance(v.equation),
        338: (v) => {
            const elapsed = number(v, 'elapsed');
            const halfLives = elapsed / number(v, 'halfLife');
            const remaining = 2 ** (-halfLives);
            return {halfLives, remaining: number(v, 'initial') * remaining, percent: 100 * remaining};
        },
        339: (v) => {
            const pressure = number(v, 'factor') * number(v, 'concentration') * gasConstant * number(v, 'temperature');
            return {pressure, atmosphere: pressure / 101.325};
        },
        340: (v) => {
            const change = number(v, 'final') - number(v, 'initial');
            const heat = number(v, 'mass') * number(v, 'specific') * change;
            return {heat, kilojoules: heat / 1000, change};
        },
        341: (v) => {
            const before = tireDiameter(v.before);
            const after = tireDiameter(v.after);
            return {before, after, change: 100 * (after / before - 1), circumference: after * Math.PI,
                trueSpeed: number(v, 'speed') * after / before};
        },
        342: (v) => {
            const halfWidthChange = (number(v, 'newWidth') - number(v, 'oldWidth')) * mmPerInch / 2;
            const newOffset = number(v, 'newOffset') - number(v, 'spacer');
            const change = newOffset - number(v, 'oldOffset');
            return {offset: newOffset, outward: halfWidthChange - change, inward: halfWidthChange + change};
        },
        343: (v) => {
            const reduction = number(v, 'gear') * number(v, 'final');
            const circumference = Math.PI * number(v, 'diameter') / 1000;
            const perRpm = circumference * 60 / (1000 * reduction);
            return {speed: perRpm * number(v, 'rpm'), rpm: number(v, 'speed') / perRpm, wheelRpm: number(v, 'rpm') / reduction};
        },
        344: (v) => {
            const gear = number(v, 'driven') / number(v, 'drive');
            const final = number(v, 'ring') / number(v, 'pinion');
            return {gear, final, overall: gear * final};
        },
        345: (v) => {
            const cylinder = cubicCentimetres(number(v, 'bore'), number(v, 'stroke'));
            const total = cylinder * number(v, 'count');
            return {cylinder, total, litres: total / 1000};
        },
        346: (v) => {
            const displacement = number(v, 'displacement');
            const clearance = number(v, 'clearance');
            return {ratio: (clearance + displacement) / clearance, total: clearance + displacement};
        },
        347: (v) => {
            if (!Object.hasOwn(unitPower, v.unit)) invalid();
            const kw = number(v, 'power') * unitPower[v.unit];
            const tonnes = number(v, 'mass') / 1000;
            return {kwPerTonne: kw / tonnes, hpPerTonne: kw / unitPower.hp / tonnes, kilogramsPerKw: kw ? number(v, 'mass') / kw : null};
        },
        348: (v) => {
            const distance = number(v, 'distance');
            const years = number(v, 'years');
            const running = distance * number(v, 'fuelPrice') / number(v, 'economy');
            const fixed = ['insurance', 'maintenance', 'tax', 'other'].reduce((sum, key) => sum + number(v, key), 0);
            const depreciation = (number(v, 'purchase') - number(v, 'resale')) / years;
            const annual = depreciation + fixed + running;
            return {running, depreciation, annual, total: annual * years, perKm: distance ? annual / distance : null};
        },
        349: (v) => {
            const distance = number(v, 'distance');
            const evEnergy = distance * number(v, 'electricity') / number(v, 'evEconomy');
            const fuel = distance * number(v, 'fuel') / number(v, 'iceEconomy');
            const ev = evEnergy + number(v, 'evOther');
            const ice = fuel + number(v, 'iceOther');
            const savings = ice - ev;
            const premium = number(v, 'premium');
            return {evEnergy, fuel, ev, ice, savings, years: premium <= 0 ? null : savings > 0 ? premium / savings : null};
        },
        350: (v) => {
            const speed = number(v, 'speed') / 3.6;
            const reaction = speed * number(v, 'reaction');
            const braking = speed ** 2 / (2 * number(v, 'deceleration'));
            return {reaction, braking, total: reaction + braking};
        },
    });
})();
