/* Labor and payroll estimates. Input and result values stay in the browser. */
(function (root) {
    'use strict';

    const DAY_MS = 86400000;
    const minimumHourly = {'2025': 10030, '2026': 10320, '2027': 10700};
    const limits = {dailyUnemployment: {'2025': 66000, '2026': 68100}, maternityMonthly: 2200000};
    const roundWon = Math.round;

    function date(iso) {
        const parsed = new Date(iso + 'T00:00:00Z');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000-') ||
            !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso) {
            throw new RangeError('달력에 있는 날짜를 입력해 주세요.');
        }
        return parsed;
    }

    function monthsAfter(start, months) {
        const anniversary = new Date(start);
        const day = anniversary.getUTCDate();
        anniversary.setUTCDate(1);
        anniversary.setUTCMonth(anniversary.getUTCMonth() + months + 1, 0);
        // When the target month has no matching day, the period expires on
        // the last day of that month and the next period starts the day after.
        anniversary.setUTCDate(Math.min(day, anniversary.getUTCDate() + 1));
        return anniversary;
    }

    function chronological(startISO, endISO) {
        const start = date(startISO);
        const end = date(endISO);
        if (start > end) throw new RangeError('입사일 이후의 날짜를 입력해 주세요.');
        return {start, end, elapsed: (end - start) / DAY_MS};
    }

    function averageWage(values) {
        const adjustedWages = Number(values.wages) + (Number(values.annualBonus) + Number(values.annualLeave)) / 4;
        const average = adjustedWages / Number(values.days);
        const basis = Math.max(average, Number(values.dailyOrdinary));
        return {adjustedWages, average, basis};
    }

    function minutes(value) {
        if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) {
            throw new RangeError('시각을 22:00처럼 24시간 형식으로 입력해 주세요.');
        }
        const [hours, minute] = value.split(':').map(Number);
        return hours * 60 + minute;
    }

    function shiftNightMinutes(start, end) {
        if (start === end) throw new RangeError('서로 다른 시작·종료 시각을 입력해 주세요.');
        const finish = end > start ? end : end + 1440;
        const overlap = (from, to) => Math.max(0, Math.min(finish, to) - Math.max(start, from));
        return overlap(0, 360) + overlap(1320, 1800) + overlap(2760, 3240);
    }

    function workingPremium(hourly, hours, holiday = false, night = 0) {
        if (night > hours) throw new RangeError('야간과 겹친 시간은 전체 근로시간 이하여야 합니다.');
        const base = hourly * hours;
        const premium = hourly * (holiday ? Math.min(hours, 8) * 0.5 + Math.max(hours - 8, 0) : hours * 0.5);
        const nightPremium = hourly * night * 0.5;
        return {
            base: roundWon(base),
            premium: roundWon(premium),
            nightPremium: roundWon(nightPremium),
            total: roundWon(base + premium + nightPremium)
        };
    }

    function businessIncomeRules({paymentDate, incomeType}) {
        date(paymentDate);
        if (!incomeType) throw new RangeError('소득 유형을 선택해 주세요.');
        if (!['general', 'exception', 'medical'].includes(incomeType)) {
            throw new RangeError('이 계산기에서 지원하지 않는 소득 유형입니다. 지급처에 소득 구분과 세율을 확인해 주세요.');
        }
        return {
            rate: incomeType === 'general' && paymentDate >= '2027-01-01' ? 2 : 3,
            smallTaxRelief: incomeType === 'medical' || paymentDate < '2024-07-01'
        };
    }

    function withheldEstimate(gross, {rate, smallTaxRelief}) {
        const income = Math.floor(gross * rate / 1000) * 10;
        if (smallTaxRelief && income < 1000) {
            return {gross, income: 0, local: 0, withholding: 0, net: gross, rates: '소액 부징수'};
        }
        const local = Math.floor(income / 100) * 10;
        const withholding = income + local;
        const rates = `${rate}% + ${rate / 10}% = ${rate * 11 / 10}%`;
        return {gross, income, local, withholding, net: gross - withholding, rates};
    }

    function businessIncome(values) {
        const rules = businessIncomeRules(values);
        const amount = Number(values.amount);
        if (values.direction === 'gross') return withheldEstimate(amount, rules);
        // Per 1,000 won, income tax is 10 × rate and local tax is 1 × rate before truncation.
        const unroundedBasis = Math.floor(amount * 1000 / (1000 - 11 * rules.rate));
        // Descending order keeps the closest pre-truncation gross as the primary result.
        const matches = [];
        const lowerBound = Math.max(amount, unroundedBasis - 22);
        for (let gross = unroundedBasis; gross >= lowerBound; gross -= 1) {
            const result = withheldEstimate(gross, rules);
            if (result.net === amount) matches.push(result);
        }
        // With relief, gross equals net and can lie outside the two-tax truncation window.
        if (rules.smallTaxRelief && amount < lowerBound) {
            const result = withheldEstimate(amount, rules);
            if (result.net === amount) matches.push(result);
        }
        if (!matches.length) throw new RangeError('입력한 실수령액을 다시 확인해 주세요.');
        const primary = matches[0];
        if (matches.length === 1) return primary;

        const possibleGross = matches.map(({gross, withholding}, index) => {
            const won = gross.toLocaleString('ko-KR') + '원';
            if (index === 0) return won + ' (대표)';
            return rules.smallTaxRelief && withholding === 0 ? won + ' (소액 부징수 가능)' : won;
        }).join('\n');
        return {...primary, possibleGross};
    }

    const tenure = root.AgeCalcTenureRules ??
        (typeof module === 'object' && module.exports ? require('./tenure-calculations.js') : null);

    root.AgeCalc100 ??= {};
    Object.assign(root.AgeCalc100, {
        1(values) {
            const {start, end, elapsed} = chronological(values.start, values.end);
            const {average, basis} = averageWage(values);
            const eligible = end >= monthsAfter(start, 12) && Number(values.weeklyHours) >= 15;
            return {days: elapsed, average: roundWon(average), basis: roundWon(basis),
                retirement: eligible ? roundWon(basis * 30 * elapsed / 365) : 0};
        },

        2(values) {
            const weekly = Number(values.weekly);
            const paidHours = weekly >= 15 && values.qualified === 'yes'
                ? weekly / Number(values.fullTime) * Number(values.fullTimeDaily) : 0;
            if (weekly > Number(values.fullTime)) {
                throw new RangeError('본인의 주 소정근로시간은 산정 기준으로 입력한 통상근로자 시간 이하여야 합니다.');
            }
            return {hours: paidHours, allowance: roundWon(paidHours * Number(values.hourly))};
        },

        3(values) {
            const lower = minimumHourly[values.year] * 0.8 * Number(values.workHours);
            const upper = limits.dailyUnemployment[values.year];
            const dailyBenefit = roundWon(Math.min(upper, Math.max(lower, Number(values.daily) * 0.6)));
            const table = values.ageGroup === 'protected' ? [120, 180, 210, 240, 270] : [120, 150, 180, 210, 240];
            const days = table[['0', '1', '3', '5', '10'].indexOf(values.insured)];
            return {lower: roundWon(lower), upper, dailyBenefit, days, total: dailyBenefit * days};
        },

        4(values) {
            const {start, end} = chronological(values.start, values.reference);
            const tentativeMonths = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
            const months = tentativeMonths - Number(monthsAfter(start, tentativeMonths) > end);
            const years = Math.floor(months / 12);
            const missed = Number(values.nonAttendance);
            const firstYear = years < 1;
            const below80 = Number(values.attendance) < 80;
            const grantPeriod = firstYear ? '입사 후 현재까지' : '직전 근속연도 기준';
            if (firstYear || below80) {
                const assessedMonths = firstYear ? months : 12;
                if (missed > assessedMonths) throw new RangeError('개근하지 않은 달 수를 평가 개월 수 이하로 입력해 주세요.');
                return {grantPeriod, months, granted: assessedMonths - missed};
            }
            return {grantPeriod, months, granted: Math.min(25, 15 + Math.floor((years - 1) / 2))};
        },

        5(values) {
            const unused = Number(values.unused);
            const payableDays = unused - Number(values.exempt);
            if (payableDays < 0) throw new RangeError('보상 제외 일수는 미사용 일수 이하여야 합니다.');
            return {payableDays, allowance: roundWon(Number(values.dailyWage) * payableDays)};
        },

        6(values) {
            const beforeBreak = shiftNightMinutes(minutes(values.start), minutes(values.end));
            const netMinutes = beforeBreak - Number(values.breakMinutes);
            if (netMinutes < 0) throw new RangeError('야간 구간 휴게시간을 야간 구간 전체 시간 이하로 입력해 주세요.');
            const nightHours = netMinutes / 60;
            const hourly = Number(values.hourly);
            const {base, premium, total} = workingPremium(hourly, nightHours);
            return {nightHours, base, nightPay: premium, total};
        },

        7(values) {
            const hours = Number(values.hours);
            return {
                standardHours: Math.min(hours, 8),
                additionalHours: Math.max(hours - 8, 0),
                ...workingPremium(Number(values.hourly), hours, true, Number(values.night))
            };
        },

        8(values) {
            return workingPremium(Number(values.hourly), Number(values.hours), false, Number(values.night));
        },

        9: businessIncome,

        10(values) {
            const monthly = Number(values.monthly) + Number(values.supplements) + Number(values.annual) / 12;
            const hourly = monthly / Number(values.monthlyHours);
            return {monthly: roundWon(monthly), hourly, daily: roundWon(hourly * Number(values.workHours))};
        },

        11(values) {
            const {adjustedWages, average, basis} = averageWage(values);
            return {adjustedWages: roundWon(adjustedWages), average: roundWon(average), basis: roundWon(basis)};
        },

        12(values) {
            const data = tenure.calculate(values.start, values.reference);
            return {years: data.years, months: data.months, days: data.days, elapsed: data.elapsedDays,
                nextDate: data.nextAnniversary?.date ?? '—', nextDays: data.nextAnniversary?.days ?? '—'};
        },

        13(values) {
            const hourly = minimumHourly[values.year];
            const weekly = Number(values.weekly);
            const weeklyPaidLeave = values.entitled === 'yes' && weekly >= 15 ? weekly / 5 : 0;
            const monthlyHours = Math.round((weekly + weeklyPaidLeave) * 365 / 84);
            const gross = hourly * monthlyHours;
            const deductions = Number(values.deductions);
            if (deductions > gross) throw new RangeError('공제액은 세전 월급 이하여야 합니다.');
            return {hourly, weeklyPaidLeave, monthlyHours, gross, net: gross - deductions};
        },

        14(values) {
            const ordinary = Number(values.ordinary);
            const months = Number(values.months);
            const commonMonths = values.mode === 'parent' ? Math.min(6, months, Number(values.partnerMonths)) : 0;
            if (values.mode === 'parent' && commonMonths === 0) {
                throw new RangeError('6+6 특례로 계산하려면 상대 부모의 적용 개월을 1개월 이상 입력해 주세요.');
            }
            const caps = [2500000, 2500000, 3000000, 3500000, 4000000, 4500000];
            const pay = Array.from({length: months}, (_, index) => {
                const ordinaryCap = index < 3 ? (values.mode === 'single' ? 3000000 : 2500000)
                    : index < 6 ? 2000000 : 1600000;
                const cap = index < commonMonths ? caps[index] : ordinaryCap;
                return roundWon(Math.max(700000, Math.min(cap, ordinary * (index < 6 ? 1 : 0.8))));
            });
            const sum = (items) => items.reduce((total, item) => total + item, 0);
            return {commonMonths, first: sum(pay.slice(0, 3)), second: sum(pay.slice(3, 6)), later: sum(pay.slice(6)),
                total: sum(pay)};
        },

        15(values) {
            const days = {single: 90, preterm: 100, multiple: 120}[values.type];
            const employerPeriod = values.type === 'multiple' ? 75 : 60;
            const ordinary = Number(values.ordinary);
            const floor = Number(values.minimum);
            const supportedMonthly = Math.min(limits.maternityMonthly, Math.max(ordinary, floor));
            const eligible = values.insured === 'yes';
            const sharedDays = eligible && values.company === 'priority' ? employerPeriod : 0;
            const supportDays = eligible ? days - employerPeriod + sharedDays : 0;
            const governmentPay = (count) => {
                const dailyCap = Math.floor(limits.maternityMonthly * count / 300) * 10;
                return Math.min(dailyCap, roundWon(supportedMonthly * count / 30));
            };
            const insurance = governmentPay(supportDays);
            const employer = Math.max(0, roundWon(ordinary * employerPeriod / 30) - governmentPay(sharedDays));
            return {days, supportDays, insurance, employer, total: insurance + employer};
        }
    });
}(globalThis));
