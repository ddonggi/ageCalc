(() => {
    'use strict';

    function numeric(value, min, max, integer = false) {
        const number = Number(value);
        if (value === undefined || String(value).trim() === '' ||
            !Number.isFinite(number) || number < min || number > max ||
            (integer && !Number.isInteger(number))) throw new RangeError();
        return number;
    }

    function option(value, options) {
        if (!options.includes(value)) throw new RangeError();
        return value;
    }

    function duration(seconds) {
        const rounded = Math.round(seconds);
        const hours = Math.floor(rounded / 3600);
        const minutes = Math.floor((rounded % 3600) / 60);
        const tail = String(rounded % 60).padStart(2, '0');
        return hours ? hours + ':' + String(minutes).padStart(2, '0') + ':' + tail : minutes + ':' + tail;
    }

    const adultWeight = value => numeric(value, 30, 350);
    const adultHeight = value => numeric(value, 100, 250);
    const bodyFat = value => numeric(value, 3, 70);
    const length = value => numeric(value, 30, 250);
    const round = (value, places = 2) => Number(value.toFixed(places));
    const bodyComposition = ({weight, fat}) => {
        const mass = adultWeight(weight);
        const fatMass = mass * bodyFat(fat) / 100;
        return {mass, fatMass, lean: mass - fatMass};
    };

    function pregnancyGain({weight, height, current}) {
        const before = adultWeight(weight);
        const bmi = before / ((adultHeight(height) / 100) ** 2);
        const gained = adultWeight(current) - before;
        // CDC's published singleton categories cover pre-pregnancy BMI below 40.
        if (bmi >= 40) throw new RangeError();
        const [lower, upper] = bmi < 18.5 ? [28,40] : bmi < 25 ? [25,35] : bmi < 30 ? [15,25] : [11,20];
        return {bmi: round(bmi, 1), gained: round(gained, 1), lower: round(lower * .45359237, 1),
            upper: round(upper * .45359237, 1)};
    }

    // WHO 2006 monthly LMS tables. Each row is boys' weight, girls' weight,
    // boys' length/height, and girls' length/height, indexed by completed months.
    // Standing-height rows start at month 24, using the separate WHO table.
    const growthLms = [
        [[0.3487, 3.3464, 0.14602], [0.3809, 3.2322, 0.14171], [1.0, 49.8842, 0.03795], [1.0, 49.1477, 0.0379]],
        [[0.2297, 4.4709, 0.13395], [0.1714, 4.1873, 0.13724], [1.0, 54.7244, 0.03557], [1.0, 53.6872, 0.0364]],
        [[0.197, 5.5675, 0.12385], [0.0962, 5.1282, 0.13], [1.0, 58.4249, 0.03424], [1.0, 57.0673, 0.03568]],
        [[0.1738, 6.3762, 0.11727], [0.0402, 5.8458, 0.12619], [1.0, 61.4292, 0.03328], [1.0, 59.8029, 0.0352]],
        [[0.1553, 7.0023, 0.11316], [-0.005, 6.4237, 0.12402], [1.0, 63.886, 0.03257], [1.0, 62.0899, 0.03486]],
        [[0.1395, 7.5105, 0.1108], [-0.043, 6.8985, 0.12274], [1.0, 65.9026, 0.03204], [1.0, 64.0301, 0.03463]],
        [[0.1257, 7.934, 0.10958], [-0.0756, 7.297, 0.12204], [1.0, 67.6236, 0.03165], [1.0, 65.7311, 0.03448]],
        [[0.1134, 8.297, 0.10902], [-0.1039, 7.6422, 0.12178], [1.0, 69.1645, 0.03139], [1.0, 67.2873, 0.03441]],
        [[0.1021, 8.6151, 0.10882], [-0.1288, 7.9487, 0.12181], [1.0, 70.5994, 0.03124], [1.0, 68.7498, 0.0344]],
        [[0.0917, 8.9014, 0.10881], [-0.1507, 8.2254, 0.12199], [1.0, 71.9687, 0.03117], [1.0, 70.1435, 0.03444]],
        [[0.082, 9.1649, 0.10891], [-0.17, 8.48, 0.12223], [1.0, 73.2812, 0.03118], [1.0, 71.4818, 0.03452]],
        [[0.073, 9.4122, 0.10906], [-0.1872, 8.7192, 0.12247], [1.0, 74.5388, 0.03125], [1.0, 72.771, 0.03464]],
        [[0.0644, 9.6479, 0.10925], [-0.2024, 8.9481, 0.12268], [1.0, 75.7488, 0.03137], [1.0, 74.015, 0.03479]],
        [[0.0563, 9.8749, 0.10949], [-0.2158, 9.1699, 0.12283], [1.0, 76.9186, 0.03154], [1.0, 75.2176, 0.03496]],
        [[0.0487, 10.0953, 0.10976], [-0.2278, 9.387, 0.12294], [1.0, 78.0497, 0.03174], [1.0, 76.3817, 0.03514]],
        [[0.0413, 10.3108, 0.11007], [-0.2384, 9.6008, 0.12299], [1.0, 79.1458, 0.03197], [1.0, 77.5099, 0.03534]],
        [[0.0343, 10.5228, 0.11041], [-0.2478, 9.8124, 0.12303], [1.0, 80.2113, 0.03222], [1.0, 78.6055, 0.03555]],
        [[0.0275, 10.7319, 0.11079], [-0.2562, 10.0226, 0.12306], [1.0, 81.2487, 0.0325], [1.0, 79.671, 0.03576]],
        [[0.0211, 10.9385, 0.11119], [-0.2637, 10.2315, 0.12309], [1.0, 82.2587, 0.03279], [1.0, 80.7079, 0.03598]],
        [[0.0148, 11.143, 0.11164], [-0.2703, 10.4393, 0.12315], [1.0, 83.2418, 0.0331], [1.0, 81.7182, 0.0362]],
        [[0.0087, 11.3462, 0.11211], [-0.2762, 10.6464, 0.12323], [1.0, 84.1996, 0.03342], [1.0, 82.7036, 0.03643]],
        [[0.0029, 11.5486, 0.11261], [-0.2815, 10.8534, 0.12335], [1.0, 85.1348, 0.03376], [1.0, 83.6654, 0.03666]],
        [[-0.0028, 11.7504, 0.11314], [-0.2862, 11.0608, 0.1235], [1.0, 86.0477, 0.0341], [1.0, 84.604, 0.03688]],
        [[-0.0083, 11.9514, 0.11369], [-0.2903, 11.2688, 0.12369], [1.0, 86.941, 0.03445], [1.0, 85.5202, 0.03711]],
        [[-0.0137, 12.1515, 0.11426], [-0.2941, 11.4775, 0.1239], [1.0, 87.1161, 0.03507], [1.0, 85.7153, 0.03764]],
        [[-0.0189, 12.3502, 0.11485], [-0.2975, 11.6864, 0.12414], [1.0, 87.972, 0.03542], [1.0, 86.5904, 0.03786]],
        [[-0.024, 12.5466, 0.11544], [-0.3005, 11.8947, 0.12441], [1.0, 88.8065, 0.03576], [1.0, 87.4462, 0.03808]],
        [[-0.0289, 12.7401, 0.11604], [-0.3032, 12.1015, 0.12472], [1.0, 89.6197, 0.0361], [1.0, 88.283, 0.0383]],
        [[-0.0337, 12.9303, 0.11664], [-0.3057, 12.3059, 0.12506], [1.0, 90.412, 0.03642], [1.0, 89.1004, 0.03851]],
        [[-0.0385, 13.1169, 0.11723], [-0.308, 12.5073, 0.12545], [1.0, 91.1828, 0.03674], [1.0, 89.8991, 0.03872]],
        [[-0.0431, 13.3, 0.11781], [-0.3101, 12.7055, 0.12587], [1.0, 91.9327, 0.03704], [1.0, 90.6797, 0.03893]],
        [[-0.0476, 13.4798, 0.11839], [-0.312, 12.9006, 0.12633], [1.0, 92.6631, 0.03733], [1.0, 91.443, 0.03913]],
        [[-0.052, 13.6567, 0.11896], [-0.3138, 13.093, 0.12683], [1.0, 93.3753, 0.03761], [1.0, 92.1906, 0.03933]],
        [[-0.0564, 13.8309, 0.11953], [-0.3155, 13.2837, 0.12737], [1.0, 94.0711, 0.03787], [1.0, 92.9239, 0.03952]],
        [[-0.0606, 14.0031, 0.12008], [-0.3171, 13.4731, 0.12794], [1.0, 94.7532, 0.03812], [1.0, 93.6444, 0.03971]],
        [[-0.0648, 14.1736, 0.12062], [-0.3186, 13.6618, 0.12855], [1.0, 95.4236, 0.03836], [1.0, 94.3533, 0.03989]],
        [[-0.0689, 14.3429, 0.12116], [-0.3201, 13.8503, 0.12919], [1.0, 96.0835, 0.03858], [1.0, 95.0515, 0.04006]],
        [[-0.0729, 14.5113, 0.12168], [-0.3216, 14.0385, 0.12988], [1.0, 96.7337, 0.03879], [1.0, 95.7399, 0.04024]],
        [[-0.0769, 14.6791, 0.1222], [-0.323, 14.2265, 0.13059], [1.0, 97.3749, 0.039], [1.0, 96.4187, 0.04041]],
        [[-0.0808, 14.8466, 0.12271], [-0.3243, 14.414, 0.13135], [1.0, 98.0073, 0.03919], [1.0, 97.0885, 0.04057]],
        [[-0.0846, 15.014, 0.12322], [-0.3257, 14.601, 0.13213], [1.0, 98.631, 0.03937], [1.0, 97.7493, 0.04073]],
        [[-0.0883, 15.1813, 0.12373], [-0.327, 14.7873, 0.13293], [1.0, 99.2459, 0.03954], [1.0, 98.4015, 0.04089]],
        [[-0.092, 15.3486, 0.12425], [-0.3283, 14.9727, 0.13376], [1.0, 99.8515, 0.03971], [1.0, 99.0448, 0.04105]],
        [[-0.0957, 15.5158, 0.12478], [-0.3296, 15.1573, 0.1346], [1.0, 100.4485, 0.03986], [1.0, 99.6795, 0.0412]],
        [[-0.0993, 15.6828, 0.12531], [-0.3309, 15.341, 0.13545], [1.0, 101.0374, 0.04002], [1.0, 100.3058, 0.04135]],
        [[-0.1028, 15.8497, 0.12586], [-0.3322, 15.524, 0.1363], [1.0, 101.6186, 0.04016], [1.0, 100.9238, 0.0415]],
        [[-0.1063, 16.0163, 0.12643], [-0.3335, 15.7064, 0.13716], [1.0, 102.1933, 0.04031], [1.0, 101.5337, 0.04164]],
        [[-0.1097, 16.1827, 0.127], [-0.3348, 15.8882, 0.138], [1.0, 102.7625, 0.04045], [1.0, 102.136, 0.04179]],
        [[-0.1131, 16.3489, 0.12759], [-0.3361, 16.0697, 0.13884], [1.0, 103.3273, 0.04059], [1.0, 102.7312, 0.04193]],
        [[-0.1165, 16.515, 0.12819], [-0.3374, 16.2511, 0.13968], [1.0, 103.8886, 0.04073], [1.0, 103.3197, 0.04206]],
        [[-0.1198, 16.6811, 0.1288], [-0.3387, 16.4322, 0.14051], [1.0, 104.4473, 0.04086], [1.0, 103.9021, 0.0422]],
        [[-0.123, 16.8471, 0.12943], [-0.34, 16.6133, 0.14132], [1.0, 105.0041, 0.041], [1.0, 104.4786, 0.04233]],
        [[-0.1262, 17.0132, 0.13005], [-0.3414, 16.7942, 0.14213], [1.0, 105.5596, 0.04113], [1.0, 105.0494, 0.04246]],
        [[-0.1294, 17.1792, 0.13069], [-0.3427, 16.9748, 0.14293], [1.0, 106.1138, 0.04126], [1.0, 105.6148, 0.04259]],
        [[-0.1325, 17.3452, 0.13133], [-0.344, 17.1551, 0.14371], [1.0, 106.6668, 0.04139], [1.0, 106.1748, 0.04272]],
        [[-0.1356, 17.5111, 0.13197], [-0.3453, 17.3347, 0.14448], [1.0, 107.2188, 0.04152], [1.0, 106.7295, 0.04285]],
        [[-0.1387, 17.6768, 0.13261], [-0.3466, 17.5136, 0.14525], [1.0, 107.7697, 0.04165], [1.0, 107.2788, 0.04298]],
        [[-0.1417, 17.8422, 0.13325], [-0.3479, 17.6916, 0.146], [1.0, 108.3198, 0.04177], [1.0, 107.8227, 0.0431]],
        [[-0.1447, 18.0073, 0.13389], [-0.3492, 17.8686, 0.14675], [1.0, 108.8689, 0.0419], [1.0, 108.3613, 0.04322]],
        [[-0.1477, 18.1722, 0.13453], [-0.3505, 18.0445, 0.14748], [1.0, 109.417, 0.04202], [1.0, 108.8948, 0.04334]],
        [[-0.1506, 18.3366, 0.13517], [-0.3518, 18.2193, 0.14821], [1.0, 109.9638, 0.04214], [1.0, 109.4233, 0.04347]],
    ];

    function growthScore(measured, [shape, median, scale]) {
        const logRatio = Math.log(measured / median);
        const score = shape === 0 ? logRatio / scale : Math.expm1(shape * logRatio) / (shape * scale);
        // Outside ±3 SD, WHO extrapolates using the distance between the 2nd and
        // 3rd SD cutoffs (the analytic LMS transform can distort the tails).
        if (Math.abs(score) <= 3) return score;
        const sign = Math.sign(score);
        const cutoff = target => median * (shape === 0 ? Math.exp(scale * target) :
            Math.pow(1 + shape * scale * target, 1 / shape));
        return 3 * sign + (measured - cutoff(3 * sign)) /
            Math.abs(cutoff(3 * sign) - cutoff(2 * sign));
    }

    function percentile(z) {
        // Normal CDF approximation, absolute error below 8e-8.
        const t = 1 / (1 + 0.2316419 * Math.abs(z));
        const tail = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t *
            (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
        return Math.min(100, Math.max(0, 100 * (z < 0 ? tail : 1 - tail)));
    }

    function growthPercentiles({sex, age, weight, height, posture}, locale = 'en') {
        const offset = option(sex, ['boy', 'girl']) === 'girl' ? 1 : 0;
        const month = numeric(age, 0, 60, true);
        let stature = numeric(height, 30, 140);
        const position = option(posture, ['recumbent','standing']);
        if (month < 24 && position === 'standing') stature += .7;
        if (month >= 24 && position === 'recumbent') stature -= .7;
        const row = growthLms[month];
        const weightZ = growthScore(numeric(weight, .5, 70), row[offset]);
        const statureZ = growthScore(stature, row[2 + offset]);
        if (weightZ < -6 || weightZ > 5 || statureZ < -6 || statureZ > 6) {
            throw new RangeError('WHO 재확인 범위를 벗어났습니다. 월령과 키·체중의 측정 단위를 확인해 주세요.');
        }
        function formattedPercentile(z) {
            const estimate = percentile(z);
            if (estimate >= .1 && estimate <= 99.9) return round(estimate, 1);
            const format = new Intl.NumberFormat(locale, {maximumFractionDigits: 1});
            return estimate < .1 ? '<' + format.format(.1) : '>' + format.format(99.9);
        }
        return {
            weightPercentile: formattedPercentile(weightZ), weightZ: round(weightZ),
            staturePercentile: formattedPercentile(statureZ), statureZ: round(statureZ),
        };
    }

    function theoreticalAlcohol({weight, volume, abv}) {
        const mass = adultWeight(weight);
        const alcohol = numeric(volume, 0, 1500) * numeric(abv, 0, 70) / 100 * .789;
        const estimated = ratio => round(alcohol / (10 * mass * ratio), 3);
        return {alcohol: round(alcohol, 1), lower: estimated(.68), upper: estimated(.55)};
    }

    function caffeineIntake(values) {
        const reference = option(values.reference, ['adult', 'pregnancy']) === 'pregnancy' ? 200 : 400;
        const total = numeric(values.coffee, 0, 1000) + numeric(values.tea, 0, 1000) +
            numeric(values.energy, 0, 1000) + numeric(values.other, 0, 1000);
        return {total, reference, above: Math.max(0, total - reference)};
    }

    function sleepShortfall({target, ...week}) {
        const goal = numeric(target, 4, 14);
        const recorded = Array.from({length: 7}, (_, index) => numeric(week['night' + (index + 1)], 0, 24));
        return {average: round(recorded.reduce((sum, hours) => sum + hours, 0) / recorded.length),
            shortfall: round(recorded.reduce((sum, hours) => sum + Math.max(0, goal - hours), 0)),
            under: recorded.filter(hours => hours < goal).length};
    }

    function marathonPrediction({distance, time, penalty}) {
        const recent = numeric(distance, 3, 42.195);
        const minutes = numeric(time, 7, 1200);
        const scaling = numeric(penalty, 1, 1.3);
        const predicted = 60 * minutes * ((42.195 / recent) ** scaling);
        return {marathon: duration(predicted), pace: duration(predicted / 42.195)};
    }

    function runningVdot({distance, time, easy, quality}) {
        const meters = numeric(distance, 1.5, 42.195) * 1000;
        const minutes = numeric(time, 4, 600);
        const velocity = meters / minutes;
        if (velocity < 80 || velocity > 500) throw new RangeError();
        const oxygen = -4.6 + .182258 * velocity + .000104 * velocity ** 2;
        const fraction = .8 + .1894393 * Math.exp(-.012778 * minutes) + .2989558 * Math.exp(-.1932605 * minutes);
        const vdot = oxygen / fraction;
        function pace(intensity) {
            const speed = (Math.sqrt(.182258 ** 2 + 4 * .000104 * (vdot * intensity + 4.6)) - .182258) / (2 * .000104);
            return duration(60000 / speed);
        }
        return {vdot: round(vdot, 1), easy: pace(numeric(easy, 55, 75) / 100),
            quality: pace(numeric(quality, 75, 95) / 100)};
    }

    function cyclingPower({mass, speed, target, grade, drag, rolling}) {
        const weight = numeric(mass, 25, 250);
        const slope = Math.atan(numeric(grade, 0, 25) / 100);
        const air = .5 * 1.225 * numeric(drag, .12, 1.2);
        const mechanical = weight * 9.80665 * (Math.sin(slope) + numeric(rolling, .001, .04) * Math.cos(slope));
        const demand = v => (air * v ** 3 + mechanical * v) / .97;
        const goal = numeric(target, 0, 2000);
        let low = 0;
        let high = 40;
        for (let i = 0; i < 56; i += 1) {
            const mid = (low + high) / 2;
            if (demand(mid) < goal) low = mid;
            else high = mid;
        }
        return {watts: round(demand(numeric(speed, 0, 120) / 3.6), 1),
            estimatedSpeed: goal === 0 ? 0 : round((low + high) / 2 * 3.6, 1)};
    }

    // Original Wilks polynomial, in constant-to-fifth-power order (IPF evaluation).
    const wilks = {
        male: [-216.0475144, 16.2606339, -.002388645, -.00113732, .00000701863, -.00000001291],
        female: [594.31747775582, -27.23842536447, .82112226871, -.00930733913, .00004731582, -.00000009054],
    };

    function wilksScore({sex, weight, total}) {
        const bodyMass = numeric(weight, 40, 150);
        const formula = wilks[option(sex, ['male', 'female'])];
        const coefficient = 500 / formula.reduceRight((value, term) => value * bodyMass + term, 0);
        return {score: round(numeric(total, 1, 1500) * coefficient), coefficient: round(coefficient, 6)};
    }

    function intervalTime({sets, rounds, work, rest, setRest, warmup, cooldown, finalRest}) {
        const blocks = numeric(sets, 1, 30, true);
        const repeats = numeric(rounds, 1, 100, true);
        const hard = blocks * repeats * numeric(work, 1, 900);
        const recovery = (blocks * (repeats - 1) + Number(option(finalRest, ['yes','no']) === 'yes')) *
            numeric(rest, 0, 900) + (blocks - 1) * numeric(setRest, 0, 900);
        const warm = numeric(warmup, 0, 3600);
        const cool = numeric(cooldown, 0, 3600);
        return {total: duration(hard + recovery + warm + cool), work: duration(hard), recovery: duration(recovery)};
    }

    function petFeeding({weight, daily, treats, kcal, meals}) {
        const mass = numeric(weight, .5, 100);
        const calories = numeric(daily, 30, 6000);
        const extras = numeric(treats, 0, 1000);
        if (extras >= calories) throw new RangeError();
        const grams = (calories - extras) * 100 / numeric(kcal, 20, 700);
        return {daily: round(grams, 1), meal: round(grams / numeric(meals, 1, 12, true), 1),
            rationEnergy: round(calories - extras, 1), rer: round(70 * (mass ** .75), 1)};
    }

    function petIdealWeight({weight, bcs, target}) {
        const current = numeric(weight, .5, 100);
        const score = numeric(bcs, 1, 9, true);
        const prescribed = target === '' ? null : numeric(target, .5, 100);
        const excess = Math.max(0, score - 5) * .1;
        const estimate = prescribed ?? (score >= 4 ? current / (1 + excess) : null);
        return {bcs: score, estimate: estimate === null ? null : round(estimate),
            difference: estimate === null ? null : round(current - estimate),
            excess: score < 4 ? null : round(excess * 100, 1)};
    }

    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        161: ({waist, height}) => {
            const ratio = length(waist) / adultHeight(height);
            return {ratio: round(ratio, 3), percent: round(ratio * 100, 1)};
        },
        162: ({waist, hip}) => ({ratio: round(length(waist) / length(hip), 3)}),
        163: (values) => {
            const {lean, fatMass} = bodyComposition(values);
            return {lean: round(lean), fat: round(fatMass)};
        },
        164: (values) => {
            const {lean} = bodyComposition(values);
            return {lean: round(lean), ffmi: round(lean / ((adultHeight(values.height) / 100) ** 2))};
        },
        165: (values) => {
            const {mass, lean} = bodyComposition(values);
            const goal = bodyFat(values.goal);
            if (goal > Number(values.fat)) throw new RangeError();
            const target = lean / (1 - goal / 100);
            return {lean: round(lean), target: round(target), change: round(Math.max(0, mass - target))};
        },
        166: pregnancyGain,
        167: growthPercentiles,
        168: theoreticalAlcohol,
        169: caffeineIntake,
        170: sleepShortfall,
        171: marathonPrediction,
        172: ({steps, time, distance}) => {
            const count = numeric(steps, 1, 100000, true);
            const minutes = numeric(time, .1, 750);
            const km = numeric(distance, .01, 150);
            return {cadence: round(count / minutes, 1), step: round(km * 1000 / count, 3),
                pace: duration(minutes * 60 / km)};
        },
        173: runningVdot,
        174: cyclingPower,
        175: ({front, rear, wheel, cadence}) => {
            const ratio = numeric(front, 20, 85, true) / numeric(rear, 8, 60, true);
            const advance = ratio * numeric(wheel, 700, 2900) / 1000;
            return {ratio: round(ratio, 3), advance: round(advance, 3),
                speed: round(advance * numeric(cadence, 0, 230) * .06, 2)};
        },
        176: ({distance, time, target}) => {
            const pace = 60 * numeric(time, .05, 1200) / numeric(distance, 10, 20000);
            return {pace: duration(pace * 100), target: duration(pace * numeric(target, 10, 30000))};
        },
        177: ({maximum, percent, increment}) => {
            const oneRep = numeric(maximum, .5, 1000);
            const intensity = numeric(percent, 1, 100);
            const plateStep = numeric(increment, .1, 20);
            const exact = oneRep * intensity / 100;
            return {exact: round(exact), rounded: round(Math.round(exact / plateStep) * plateStep),
                schedule: [50, 60, 70, 75, 80, 85, 90, 95, 100].map(value =>
                    [value, round(oneRep * value / 100), round(Math.round(oneRep * value / 100 / plateStep) * plateStep)])};
        },
        178: wilksScore,
        179: intervalTime,
        180: ({mode, steps, step, distance, speed}) => {
            const km = option(mode, ['steps','distance']) === 'steps' ?
                numeric(steps, 1, 100000, true) * numeric(step, 20, 150) / 100000 :
                numeric(distance, .01, 100);
            const pace = numeric(speed, .5, 12);
            return {total: duration(3600 * km / pace), distance: round(km, 3), pace: duration(3600 / pace)};
        },
        198: petFeeding,
        199: petIdealWeight,
    });
})();
