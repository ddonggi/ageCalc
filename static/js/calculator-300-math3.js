(() => {
    'use strict';

    const values = (fields, ...keys) => keys.map(key => Number(fields[key]));
    const radians = degrees => degrees * Math.PI / 180;
    const degrees = angle => angle * 180 / Math.PI;
    function sampleList(input, locale = 'en') {
        const decimalComma = new Intl.NumberFormat(locale).format(1.5).includes(',');
        const separator = decimalComma ? /[;\s]+/u : /[,;\s]+/u;
        const tokens = input.trim().split(separator);
        if (tokens.length > 500) throw new RangeError();
        return tokens.map(token => {
            const decimal = decimalComma ? token.replace(',', '.') : token;
            if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/iu.test(decimal)) throw new RangeError();
            const number = Number(decimal);
            if (!Number.isFinite(number) || Math.abs(number) > 1e12) throw new RangeError();
            return number;
        });
    }

    function pairedMoments(v, locale) {
        const x = sampleList(v.x, locale);
        const y = sampleList(v.y, locale);
        if (x.length !== y.length || x.length < 2) throw new RangeError();
        let xMean = 0;
        let yMean = 0;
        let xSquares = 0;
        let ySquares = 0;
        let cross = 0;
        x.forEach((xValue, i) => {
            const dx = xValue - xMean;
            const dy = y[i] - yMean;
            xMean += dx / (i + 1);
            yMean += dy / (i + 1);
            xSquares += dx * (xValue - xMean);
            ySquares += dy * (y[i] - yMean);
            cross += dx * (y[i] - yMean);
        });
        return {xMean, yMean, xSquares, ySquares, cross, count: x.length};
    }

    function correlation({xSquares, ySquares, cross}) {
        if (!(xSquares > 0 && ySquares > 0)) throw new RangeError();
        return Math.max(-1, Math.min(1, cross / Math.sqrt(xSquares) / Math.sqrt(ySquares)));
    }

    function quantile(sorted, probability) {
        const index = (sorted.length - 1) * probability;
        const lower = Math.floor(index);
        const fraction = index - lower;
        return sorted[lower] + (sorted[Math.ceil(index)] - sorted[lower]) * fraction;
    }

    function quartiles(v, locale) {
        const sorted = sampleList(v.data, locale).sort((a, b) => a - b);
        const q1 = quantile(sorted, .25);
        const median = quantile(sorted, .5);
        const q3 = quantile(sorted, .75);
        const iqr = q3 - q1;
        return {sorted, q1, median, q3, iqr};
    }

    // erfc approximation in the positive tail. Evaluate the upper tail directly
    // so tiny probabilities are not lost to 1 - CDF cancellation.
    function normalTail(z) {
        if (Math.abs(z) <= 1) {
            // Central series avoids a discontinuity at zero in the tail approximation.
            let term = z;
            let integral = term;
            for (let k = 1; k <= 12; k++) {
                term *= -z * z / (2 * k);
                integral += term / (2 * k + 1);
            }
            return .5 - integral / Math.sqrt(2 * Math.PI);
        }
        if (z < 0) return 1 - normalTail(-z);
        const x = z / Math.SQRT2;
        const t = 1 / (1 + .5 * x);
        const polynomial = -1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 +
            t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 +
            t * (-.82215223 + t * .17087277))))))));
        return .5 * t * Math.exp(-x * x + polynomial);
    }

    const critical = {90: 1.64485362695147, 95: 1.95996398454005, 99: 2.57582930354890};
    const localeStrings = {
        ko: {pass: '충족', fail: '미충족', significant: '통계적으로 유의', ordinary: '통계적으로 유의하지 않음', insufficient: '표본 부족'},
        en: {pass: 'Meets threshold', fail: 'Below threshold', significant: 'Statistically significant', ordinary: 'Not statistically significant', insufficient: 'Too few observed outcomes'},
        ja: {pass: '基準を満たす', fail: '基準未満', significant: '統計的に有意', ordinary: '統計的に有意ではない', insufficient: '観測数不足'},
        es: {pass: 'Cumple el umbral', fail: 'Por debajo del umbral', significant: 'Estadísticamente significativo', ordinary: 'Sin significación estadística', insufficient: 'Muy pocos resultados observados'},
        pt: {pass: 'Atende ao limite', fail: 'Abaixo do limite', significant: 'Estatisticamente significativo', ordinary: 'Sem significância estatística', insufficient: 'Poucos resultados observados'},
        zh: {pass: '达到阈值', fail: '低于阈值', significant: '具有统计显著性', ordinary: '无统计显著性', insufficient: '观察结果过少'},
    };
    const localized = locale => localeStrings[locale?.split('-')[0]] || localeStrings.en;

    function binomialRange(v) {
        const [n, percent, low, high] = values(v, 'trials', 'chance', 'low', 'high');
        if (![n, low, high].every(Number.isInteger) || n < 1 || n > 2000 || low < 0 || high > n || low > high ||
            percent < 0 || percent > 100) throw new RangeError();
        const p = percent / 100;
        if (p === 0 || p === 1) {
            const outcome = p === 0 ? 0 : n;
            return {
                range: outcome >= low && outcome <= high ? 100 : 0,
                atMost: outcome <= high ? 100 : 0,
                atLeast: outcome >= low ? 100 : 0,
            };
        }
        // Start at the most likely count, then walk toward both tails. The common
        // scaling factor cancels during normalization, even for extreme p.
        const mode = Math.min(n, Math.floor((n + 1) * p));
        let total = 0, range = 0, atMost = 0, atLeast = 0;
        function include(k, weight) {
            total += weight;
            if (low <= k && k <= high) range += weight;
            if (k <= high) atMost += weight;
            if (low <= k) atLeast += weight;
        }
        include(mode, 1);
        for (let k = mode, weight = 1; k > 0 && weight > 0; k--) {
            weight *= k / (n - k + 1) * (1 - p) / p;
            include(k - 1, weight);
        }
        for (let k = mode, weight = 1; k < n && weight > 0; k++) {
            weight *= (n - k) / (k + 1) * p / (1 - p);
            include(k + 1, weight);
        }
        return {range: 100 * range / total, atMost: 100 * atMost / total, atLeast: 100 * atLeast / total};
    }

    const hyperfocal = (focal, aperture, circle) => focal ** 2 / (aperture * circle) + focal;

    function hexLuminance(value) {
        const hex = value.trim().replace(/^#/, '');
        if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/iu.test(hex)) throw new RangeError();
        const longHex = hex.length === 3 ? Array.from(hex, character => character + character).join('') : hex;
        const weights = [.2126, .7152, .0722];
        return weights.reduce((sum, weight, i) => {
            const channel = parseInt(longHex.slice(2 * i, 2 * i + 2), 16) / 255;
            return sum + weight * (channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
        }, 0);
    }

    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        211(v) {
            const [width, height] = values(v, 'width', 'height');
            return {area: width * height, perimeter: 2 * (width + height), diagonal: Math.hypot(width, height)};
        },
        212(v) {
            const [first, second, height] = values(v, 'first', 'second', 'height');
            return {area: (first + second) * height / 2, mean: (first + second) / 2};
        },
        213(v) {
            const [radius, height] = values(v, 'radius', 'height');
            return {volume: Math.PI * radius ** 2 * height, base: Math.PI * radius ** 2, surface: 2 * Math.PI * radius * (radius + height)};
        },
        214(v) {
            const [radius] = values(v, 'radius');
            return {volume: 4 / 3 * Math.PI * radius ** 3, surface: 4 * Math.PI * radius ** 2};
        },
        215(v) {
            const [radius, height] = values(v, 'radius', 'height');
            const slant = Math.hypot(radius, height);
            return {volume: Math.PI * radius ** 2 * height / 3, slant, surface: Math.PI * radius * (radius + slant)};
        },
        216(v) {
            const [first, second] = values(v, 'first', 'second');
            if (v.mode === 'hypotenuse') return {hypotenuse: Math.hypot(first, second)};
            if (v.mode !== 'leg' || !(first > second)) throw new RangeError();
            return {leg: Math.sqrt(first - second) * Math.sqrt(first + second)};
        },
        217(v) {
            const angle = Number(v.angle);
            const quarterTurns = angle / (v.unit === 'degrees' ? 90 : Math.PI / 2);
            if (Number.isInteger(quarterTurns)) {
                const quadrant = (quarterTurns % 4 + 4) % 4;
                return {sine: [0, 1, 0, -1][quadrant], cosine: [1, 0, -1, 0][quadrant],
                    tangent: quadrant % 2 ? '—' : 0};
            }
            const rad = v.unit === 'degrees' ? radians(angle % 360) : angle;
            return {sine: Math.sin(rad), cosine: Math.cos(rad), tangent: Math.tan(rad)};
        },
        218(v) {
            const [x1, y1, x2, y2] = values(v, 'x1', 'y1', 'x2', 'y2');
            const dx = x2 - x1, dy = y2 - y1;
            if (dx === 0 && dy === 0) throw new RangeError();
            return {dx, dy, slope: dx === 0 ? '—' : dy / dx, angle: dx === 0 ? 90 : degrees(Math.atan(dy / dx))};
        },
        219(v) {
            const [x1, y1, x2, y2] = values(v, 'x1', 'y1', 'x2', 'y2');
            return {distance: Math.hypot(x2 - x1, y2 - y1), midpointX: (x1 + x2) / 2, midpointY: (y1 + y2) / 2};
        },
        220(v) {
            const [argument, base] = values(v, 'argument', 'base');
            if (!(argument > 0 && base > 0) || base === 1) throw new RangeError();
            return {custom: Math.log(argument) / Math.log(base), natural: Math.log(argument), decimal: Math.log10(argument)};
        },
        221(v) {
            const [score, mean, deviation] = values(v, 'score', 'mean', 'deviation');
            if (!(deviation > 0)) throw new RangeError();
            const z = (score - mean) / deviation;
            return {z, percentile: 100 * normalTail(-z)};
        },
        222(v) {
            const [mean, deviation, n] = values(v, 'mean', 'deviation', 'sample');
            if (!(deviation > 0 && n > 0)) throw new RangeError();
            const error = deviation / Math.sqrt(n);
            const margin = critical[v.level] * error;
            return {lower: mean - margin, upper: mean + margin, margin, error};
        },
        223(v) {
            const [share, margin, population] = values(v, 'share', 'margin', 'population');
            if (!(share > 0 && share < 100 && margin > 0 && population >= 0)) throw new RangeError();
            const p = share / 100;
            const initial = critical[v.level] ** 2 * p * (1 - p) / (margin / 100) ** 2;
            const adjusted = population > 0 ? initial / (1 + (initial - 1) / population) : initial;
            return {required: Math.ceil(adjusted), unlimited: Math.ceil(initial)};
        },
        224(v, locale) {
            const moments = pairedMoments(v, locale);
            const r = correlation(moments);
            return {r, squared: r * r, count: moments.count};
        },
        225(v, locale) {
            const moments = pairedMoments(v, locale);
            if (!(moments.xSquares > 0)) throw new RangeError();
            const slope = moments.cross / moments.xSquares;
            const intercept = moments.yMean - slope * moments.xMean;
            const rsq = moments.ySquares > 0 ? correlation(moments) ** 2 : '—';
            return {slope, intercept, rsq, prediction: moments.yMean + slope * (Number(v.predict) - moments.xMean)};
        },
        226(v, locale) {
            const {sorted, q1, median, q3, iqr} = quartiles(v, locale);
            return {minimum: sorted[0], q1, median, q3, maximum: sorted.at(-1), iqr};
        },
        227(v, locale = 'en') {
            const {sorted, q1, q3, iqr} = quartiles(v, locale);
            const spread = Number(v.multiplier) * iqr;
            const lower = q1 - spread;
            const upper = q3 + spread;
            const outliers = sorted.filter(x => x < lower || x > upper);
            const format = new Intl.NumberFormat(locale, {maximumSignificantDigits: 15});
            return {lower, upper, iqr, count: outliers.length, outliers: outliers.map(x => format.format(x)).join('; ') || '—'};
        },
        228: binomialRange,
        229(v) {
            const [mean, deviation, low, high] = values(v, 'mean', 'deviation', 'low', 'high');
            if (!(deviation > 0) || low > high) throw new RangeError();
            const a = (low - mean) / deviation;
            const b = (high - mean) / deviation;
            const span = b - a;
            const center = a + span / 2;
            // A narrow interval is more accurate as density times width than
            // as the difference of two nearly identical approximate CDFs.
            const between = span * (1 + Math.abs(center)) < .0001
                ? span * Math.exp(-center * center / 2) / Math.sqrt(2 * Math.PI)
                : a >= 0 ? normalTail(a) - normalTail(b) : normalTail(-b) - normalTail(-a);
            return {below: 100 * normalTail(-a), between: 100 * Math.max(0, between), above: 100 * normalTail(b)};
        },
        230(v, locale) {
            const [nA, countA, nB, countB, alpha] = values(v, 'nA', 'countA', 'nB', 'countB', 'alpha');
            if (nA <= 0 || nB <= 0 || countA < 0 || countB < 0 || countA > nA || countB > nB) throw new RangeError();
            const a = countA / nA;
            const b = countB / nB;
            const {insufficient, significant, ordinary} = localized(locale);
            const base = {a: 100 * a, b: 100 * b, diff: 100 * (b - a)};
            if (Math.min(countA, nA - countA, countB, nB - countB) < 5) return {...base, status: insufficient};
            const pooled = (countA + countB) / (nA + nB);
            const z = (b - a) / Math.sqrt(pooled * (1 - pooled) * (1 / nA + 1 / nB));
            const p = 200 * normalTail(Math.abs(z));
            return {...base, z, p, status: Math.abs(z) > critical[100 - alpha] ? significant : ordinary};
        },
        251(v) {
            const [width, height, focal] = values(v, 'width', 'height', 'focal');
            const dimensionAngle = d => degrees(2 * Math.atan(d / (2 * focal)));
            return {horizontal: dimensionAngle(width), vertical: dimensionAngle(height), diagonal: dimensionAngle(Math.hypot(width, height))};
        },
        252(v) {
            const [width, height, focal] = values(v, 'width', 'height', 'focal');
            const crop = Math.hypot(36, 24) / Math.hypot(width, height);
            return {crop, equivalent: crop * focal};
        },
        253(v) {
            const [focal, aperture, circle, subject] = values(v, 'focal', 'aperture', 'circle', 'subject');
            const focus = subject * 1000;
            if (focus <= focal) throw new RangeError();
            const h = hyperfocal(focal, aperture, circle);
            const slope = h - focal;
            const near = focus * slope / (slope + focus - focal) / 1000;
            const far = focus >= h ? Infinity : focus * slope / (slope - focus + focal) / 1000;
            return {near, far: Number.isFinite(far) ? far : '∞', depth: Number.isFinite(far) ? far - near : '∞', hyperfocal: h / 1000};
        },
        254(v) {
            const h = hyperfocal(...values(v, 'focal', 'aperture', 'circle')) / 1000;
            return {hyperfocal: h, near: h / 2, far: '∞'};
        },
        255(v) {
            const [aperture, denominator, iso] = values(v, 'aperture', 'denominator', 'iso');
            const ev = 2 * Math.log2(aperture) + Math.log2(denominator);
            return {ev, ev100: ev - Math.log2(iso / 100), seconds: 1 / denominator};
        },
        256(v) {
            const [denominator, stops] = values(v, 'denominator', 'stops');
            const factor = 2 ** stops;
            return {seconds: factor / denominator, denominator: denominator / factor, factor};
        },
        257(v) {
            const [amount, custom] = values(v, 'amount', 'custom');
            const fps = v.rate === 'custom' ? custom : {'23.976': 24000 / 1001, '29.97': 30000 / 1001,
                '59.94': 60000 / 1001}[v.rate] ?? Number(v.rate);
            if (!(fps > 0)) throw new RangeError();
            if (v.mode === 'frames') {
                if (!Number.isInteger(amount)) throw new RangeError();
                return {seconds: amount / fps, fps};
            }
            const exact = amount * fps;
            if (!Number.isFinite(exact)) throw new RangeError();
            return {frames: Math.round(exact), exact, fps};
        },
        258(v) {
            const [size, duration, audio, overhead] = values(v, 'size', 'duration', 'audio', 'overhead');
            const total = size * 8000 / duration;
            const streams = total * (1 - overhead / 100);
            if (streams < audio) throw new RangeError();
            return {video: (streams - audio) / 1000, streams: streams / 1000, total: total / 1000};
        },
        259(v) {
            const [width, height, ppi] = values(v, 'width', 'height', 'ppi');
            return {widthIn: width / ppi, heightIn: height / ppi, widthCm: 2.54 * width / ppi, heightCm: 2.54 * height / ppi};
        },
        260(v, locale) {
            const foreground = hexLuminance(v.foreground);
            const background = hexLuminance(v.background);
            const ratio = (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
            const {pass, fail} = localized(locale);
            const result = threshold => ratio >= threshold ? pass : fail;
            return {ratio: Math.floor(ratio * 10000) / 10000, normalAA: result(4.5), largeAA: result(3),
                normalAAA: result(7), largeAAA: result(4.5)};
        },
    });
})();
