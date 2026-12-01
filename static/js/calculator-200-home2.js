(() => {
    'use strict';

    function numeric(value, min = 0, max = 1e14) {
        const number = Number(value);
        if (String(value ?? '').trim() === '' || !Number.isFinite(number) || number < min || number > max) {
            throw new RangeError();
        }
        return number;
    }

    function integer(value, min, max) {
        const number = numeric(value, min, max);
        if (!Number.isInteger(number)) throw new RangeError();
        return number;
    }

    function choice(value, options) {
        if (!Object.hasOwn(options, value)) throw new RangeError();
        return options[value];
    }

    function sum(...amounts) {
        return amounts.reduce((total, value) => total + numeric(value), 0);
    }

    function money(value) {
        return Math.round(value);
    }

    function jeonseLoan({ principal, annualRate, months, otherFees }) {
        const capital = numeric(principal);
        const monthly = capital * numeric(annualRate, 0, 100) / 1200;
        const termInterest = monthly * integer(months, 1, 600);
        return { monthly: money(monthly), termInterest: money(termInterest), borrowingCost: money(termInterest) + numeric(otherFees), maturityPrincipal: capital };
    }

    // HUG published annual percent by insured amount, property type and debt band.
    const hugRates = [
        { apartment: [.097, .117, .137], other: [.111, .142, .172] },
        { apartment: [.102, .124, .146], other: [.117, .151, .184] },
        { apartment: [.107, .131, .154], other: [.124, .161, .197] },
        { apartment: [.113, .138, .164], other: [.132, .172, .211] },
    ];

    function depositProtection({ insured, deposit, propertyValue, priorityDebt, days, propertyType, seniorEvidence, discount }) {
        const amount = numeric(insured, 1);
        const leaseDeposit = numeric(deposit, 1);
        const market = numeric(propertyValue, 1);
        const debt = numeric(priorityDebt);
        if (amount > leaseDeposit) throw new RangeError('보증 신청금액은 전세보증금을 넘을 수 없습니다.');
        const debtRatio = (debt + leaseDeposit) / market;
        const bracket = [1e8, 2e8, 5e8, Infinity].findIndex(limit => amount <= limit);
        const missingRequiredEvidence = propertyType === 'other' && seniorEvidence === 'missing';
        const band = missingRequiredEvidence || debtRatio > .8 ? 2 : debtRatio > .7 ? 1 : 0;
        const rate = choice(propertyType, hugRates[bracket])[band];
        const base = amount * rate / 100 * integer(days, 1, 3650) / 365;
        const surcharge = debt / market > .5 ? base * .1 : 0;
        const fee = (base + surcharge) * (1 - numeric(discount, 0, 100) / 100);
        return { debtRatio: debtRatio * 100, rate, base: money(base), surcharge: money(surcharge), fee: money(fee) };
    }

    function rentalCredit({ wages, totalIncome, rentPaid, eligible }) {
        const annualWages = numeric(wages);
        const income = numeric(totalIncome);
        const rent = numeric(rentPaid);
        const qualifies = eligible === 'yes' && annualWages > 0 && annualWages <= 8e7 && income <= 7e7;
        const rate = qualifies ? (annualWages <= 5.5e7 && income <= 4.5e7 ? 17 : 15) : 0;
        const cap = rate ? Math.min(rent, 1e7) : 0;
        return { rate, cap, taxCredit: Math.floor(cap * rate / 100) };
    }

    function housingComparison(values) {
        const months = integer(values.months, 1, 600);
        const savingsRate = numeric(values.savingsRate, 0, 100) / 100;
        const loanRate = numeric(values.loanRate, 0, 100) / 100;
        function cost(deposit, debt) {
            const amount = numeric(deposit);
            const borrowed = numeric(debt, 0, amount);
            return ((amount - borrowed) * savingsRate + borrowed * loanRate) / 12;
        }
        const first = cost(values.depositA, values.loanA);
        const secondBeforeRent = cost(values.depositB, values.loanB);
        const second = secondBeforeRent + numeric(values.rentB);
        return {
            aMonthly: first, bMonthly: second,
            aTotal: first * months, bTotal: second * months,
            difference: (second - first) * months,
            equivalentRent: first - secondBeforeRent,
        };
    }

    function movingBudget({ base, distance, unitRate, packing, access, extras, reserveRate }) {
        const transport = numeric(distance) * numeric(unitRate);
        const subtotal = sum(base, transport, packing, access, extras);
        const reserve = subtotal * numeric(reserveRate, 0, 100) / 100;
        return { transport, subtotal, reserve, total: subtotal + reserve };
    }

    function repairFund({ monthly, months, adjustments, returned }) {
        const paid = numeric(monthly) * integer(months, 0, 600) + numeric(adjustments, -1e12);
        if (paid < 0) throw new RangeError('조정 후 납부한 금액이 음수입니다.');
        const previous = numeric(returned, 0, paid);
        return { paid, previous, remaining: paid - previous };
    }

    function roomArea({ length, width, apartmentArea }) {
        const squareMeters = numeric(length, .01, 1000) * numeric(width, .01, 1000);
        const apartment = numeric(apartmentArea);
        if (apartment && squareMeters > apartment) throw new RangeError();
        return { squareMeters, pyeong: squareMeters * .3025, squareFeet: squareMeters / .09290304,
            share: apartment ? squareMeters / apartment * 100 : null };
    }

    function areaRatio({ lotArea, measuredArea, limit }) {
        const lot = numeric(lotArea, .01);
        const measured = numeric(measuredArea);
        const maximum = lot * numeric(limit, 0, 10000) / 100;
        return { ratio: measured / lot * 100, maximum, remaining: maximum - measured };
    }

    function debtToIncome({ income, newMortgage, existingMortgage, otherInterest, limit }) {
        const annualIncome = numeric(income, 1);
        const current = sum(existingMortgage, otherInterest);
        const combined = current + numeric(newMortgage);
        const ceiling = annualIncome * numeric(limit, 0, 100) / 100;
        return { ratio: combined / annualIncome * 100, annualTotal: combined, annualRemaining: ceiling - combined, maximumNewAnnual: Math.max(0, ceiling - current) };
    }

    const cumulativeGrades = {
        five: [10, 34, 66, 90, 100],
        nine: [4, 11, 23, 40, 60, 77, 89, 96, 100],
    };

    function schoolRank({ group, rank, ties, system }) {
        const total = integer(group, 1, 100000);
        const first = integer(rank, 1, total);
        const tied = integer(ties, 1, total - first + 1);
        const midpoint = first + (tied - 1) / 2;
        const percentile = midpoint / total * 100;
        const thresholds = choice(system, cumulativeGrades);
        const boundaries = thresholds.map(value => Math.round(total * value / 100));
        const firstBucket = boundaries.findIndex(boundary => first <= boundary);
        const lastBucket = boundaries.findIndex(boundary => first + tied - 1 <= boundary);
        const useMidpoint = tied > 1 && (system === 'five' || firstBucket !== lastBucket);
        const grade = (useMidpoint ? thresholds.findIndex(threshold => midpoint * 100 <= threshold * total) : firstBucket) + 1;
        return { grade, midpoint, percentile };
    }

    function numberList(text, locale) {
        return String(text).trim().split(/[;\s]+/u).map(item => {
            const decimalComma = /^(es|pt)(-|$)/i.test(locale);
            const normalized = decimalComma ? item.replace(',', '.') : item;
            if (!/^\d+(?:\.\d+)?$/.test(normalized)) throw new RangeError();
            return Number(normalized);
        });
    }

    function gpa({ gpaValues, creditValues, scale }, locale) {
        const maximum = numeric(scale, .01, 100);
        const grades = numberList(gpaValues, locale);
        const points = numberList(creditValues, locale);
        if (grades.length !== points.length || grades.some(value => value > maximum) ||
            points.some(value => value <= 0 || value > 100)) throw new RangeError();
        const credits = sum(...points);
        const gradePoints = sum(...grades.map((value, index) => value * points[index]));
        return { gpa: gradePoints / credits, credits, gradePoints };
    }

    function gpaConversion({ gpa, scale, destination }) {
        const maximum = numeric(scale, .01, 100);
        const fraction = numeric(gpa, 0, maximum) / maximum;
        return { score100: fraction * 100, otherScale: fraction * numeric(destination, .01, 100) };
    }

    const absoluteCuts = {
        english: [90, 80, 70, 60, 50, 40, 30, 20],
        history: [40, 35, 30, 25, 20, 15, 10, 5],
        language: [45, 40, 35, 30, 25, 20, 15, 10],
    };

    function csatGrade({ subject, score, cuts }) {
        const maximum = subject === 'english' ? 100 : subject === 'manual' ? 300 : 50;
        const result = integer(score, 0, maximum);
        const thresholds = subject === 'manual' ? numberList(cuts, 'ko') : choice(subject, absoluteCuts);
        if (thresholds.length !== 8 || thresholds.some((value, index) =>
            !Number.isInteger(value) || value < 0 || value > maximum || (index && thresholds[index - 1] < value))) {
            throw new RangeError('같은 점수 척도에서 1~8등급 하한 8개를 높은 순서대로 입력해 주세요.');
        }
        const index = thresholds.findIndex(boundary => result >= boundary);
        const grade = index === -1 ? 9 : index + 1;
        return { grade, score: result, nextGrade: grade > 1 ? thresholds[grade - 2] - result : null };
    }

    function examScore({ questions, wrong, blank, maximum }) {
        const count = integer(questions, 1, 100000);
        const incorrect = integer(wrong, 0, count);
        const unanswered = integer(blank, 0, count - incorrect);
        const correct = count - incorrect - unanswered;
        return { correct, accuracy: correct / count * 100, score: correct / count * numeric(maximum, .01) };
    }

    function passingScore({ questions, maximum, target }) {
        const count = integer(questions, 1, 100000);
        const total = numeric(maximum, .01);
        const targetScore = numeric(target, 0, total);
        const exact = targetScore * count / total;
        const required = Math.ceil(exact - Number.EPSILON * exact);
        return { required, allowedMisses: count - required, attainableScore: required / count * total };
    }

    function toeicPlan({ listening, reading, target, plannedListening, correctListening, correctReading }) {
        function section(value) {
            const score = integer(value, 5, 495);
            if (score % 5) throw new RangeError('환산 점수는 5점 단위로 입력해 주세요.');
            return score;
        }
        const current = section(listening) + section(reading);
        const goal = integer(target, 10, 990);
        if (goal % 5) throw new RangeError('목표 점수는 5점 단위로 입력해 주세요.');
        const requiredReading = Math.max(5, goal - section(plannedListening));
        if (requiredReading > 495) throw new RangeError('입력한 LC 목표로는 RC가 495점을 받아도 총점 목표에 닿을 수 없습니다.');
        return { current, gap: Math.max(0, goal - current), requiredReading,
            correct: integer(correctListening, 0, 100) + integer(correctReading, 0, 100) };
    }

    function dateNumber(date) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new RangeError();
        const value = Date.parse(date + 'T00:00:00Z');
        if (!Number.isFinite(value) || new Date(value).toISOString().slice(0, 10) !== date) throw new RangeError();
        return value / 86400000;
    }

    function studyTime({ hours, done, start, exam, daysPerWeek, minutesPerSession }) {
        const remaining = Math.max(0, numeric(hours) - numeric(done));
        const days = integer(dateNumber(exam) - dateNumber(start), 1, 3660);
        const frequency = integer(daysPerWeek, 1, 7);
        const sessions = Math.max(1, Math.floor(days / 7) * frequency + Math.floor(days % 7 * frequency / 7));
        const sessionMinutes = (remaining / sessions) * 60;
        const availableHours = sessions * numeric(minutesPerSession, 1, 1440) / 60;
        return { days, sessions, sessionMinutes, sessionHours: sessionMinutes / 60,
            hoursGap: availableHours - remaining };
    }

    function readingTime({ amount, done, pace, dailyMinutes }) {
        const total = numeric(amount);
        const remaining = total - numeric(done, 0, total);
        const minutes = remaining / numeric(pace, .01);
        const daily = numeric(dailyMinutes, 1, 1440);
        return { minutes, hours: minutes / 60, readingDays: Math.ceil(minutes / daily) };
    }

    function typingSpeed({ characters, mistakes, seconds }) {
        const typed = integer(characters, 0, 1000000);
        const errors = integer(mistakes, 0, typed);
        const minutes = numeric(seconds, .01, 86400) / 60;
        const cpm = typed / minutes;
        return { cpm, wpm: cpm / 5, accurateWpm: (typed - errors) / minutes / 5,
            accuracy: typed ? (typed - errors) / typed * 100 : 0 };
    }

    const parcelBands = {
        counter: [[3, 80, 4000], [5, 100, 4500], [7, 100, 5000], [10, 120, 6000], [15, 120, 7000],
            [20, 120, 8000], [25, 120, 11000], [30, 160, 13000]],
        pickup: [[5, 80, 5000], [10, 100, 8000], [20, 120, 10000], [30, 160, 14000]],
        hanjin: [[5, 80, 4300], [10, 120, 5500], [20, 160, 6500]],
    };

    function parcelComparison({ length, width, height, mass }) {
        const sides = [length, width, height].map(value => numeric(value, .1, 120));
        const size = sum(...sides);
        const weight = numeric(mass, .001, 30);
        const withinSize = (limit) => size <= limit + Number.EPSILON * limit * 4;
        if (size < 35 || !withinSize(160)) throw new RangeError('표준 택배 비교는 세 변의 합이 35~160cm인 상자를 지원합니다.');
        const fees = Object.fromEntries(Object.entries(parcelBands).map(([name, bands]) => {
            const longestLimit = name === 'hanjin' ? 120 : 100;
            const band = Math.max(...sides) > longestLimit ? undefined :
                bands.find(([maxWeight, maxSize]) => weight <= maxWeight && withinSize(maxSize));
            return [name, band?.[2] ?? null];
        }));
        const offers = Object.values(fees).filter(fee => fee !== null);
        if (!offers.length) throw new RangeError('비교 대상의 표준 접수 조건을 충족하는 서비스가 없습니다.');
        return { size, ...fees, minimum: Math.min(...offers) };
    }

    function postalRate({ grams, form, service }) {
        const surcharge = choice(service, { ordinary: 0, registered: 2400, express: 3400 });
        const weight = numeric(grams, .01, service === 'express' ? 30000 : 6000);
        let base = 590;
        if (form === 'standard' && weight <= 50) {
            base = weight <= 5 ? 470 : weight <= 25 ? 500 : 520;
        } else {
            base += Math.ceil(Math.max(0, Math.min(weight, 1000) - 50) / 50) * 120;
            base += Math.ceil(Math.max(0, Math.min(weight, 2000) - 1000) / 200) * 120;
            base += Math.ceil(Math.max(0, weight - 2000) / 1000) * 400;
        }
        return { base, surcharge, total: base + surcharge };
    }

    const calculators = {
        131: jeonseLoan, 132: depositProtection, 133: rentalCredit, 134: housingComparison,
        135: movingBudget, 136: repairFund, 137: roomArea, 138: areaRatio, 139: areaRatio,
        140: debtToIncome, 141: schoolRank, 142: gpa, 143: gpaConversion, 144: csatGrade,
        145: examScore, 146: passingScore, 147: toeicPlan, 148: studyTime, 149: readingTime,
        150: typingSpeed, 191: parcelComparison, 193: postalRate,
    };
    Object.assign(globalThis.AgeCalc100 ??= {}, calculators);
    if (typeof module !== 'undefined') module.exports = calculators;
})();
