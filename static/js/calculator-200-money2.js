(() => {
    'use strict';

    const numbers = (values, ...keys) => keys.map(key => Number(values[key]));
    const ratio = rate => rate / 100;
    const round = amount => Math.round(amount * 100) / 100;
    const won = amount => Math.floor(Math.max(0, amount));
    const tens = amount => Math.floor(Math.max(0, amount) / 10) * 10;

    function discountSeries(periods, rate) {
        return rate === 0 ? periods : -Math.expm1(-periods * Math.log1p(rate)) / rate;
    }

    function growthSeries(periods, rate) {
        return rate === 0 ? periods : Math.expm1(periods * Math.log1p(rate)) / rate;
    }

    function loan(cost, annual, months) {
        const payment = cost / discountSeries(months, annual / 1200);
        return {payment, interest: Math.max(0, payment * months - cost)};
    }

    const brackets = [14e6, 50e6, 88e6, 150e6, 300e6, 500e6, 1e9, Infinity];
    const rates = [6, 15, 24, 35, 38, 40, 42, 45];
    function incomeTax(base) {
        let accumulated = 0;
        let lower = 0;
        for (let i = 0; i < brackets.length; i++) {
            accumulated += (Math.min(base, brackets[i]) - lower) * rates[i];
            if (base <= brackets[i]) return accumulated / 100;
            lower = brackets[i];
        }
    }

    function bondYield(face, price, annualCoupon, periods, frequency) {
        const coupon = face * ratio(annualCoupon) / frequency;
        function presentValue(rate) {
            return (coupon === 0 ? 0 : coupon * discountSeries(periods, rate))
                + face * Math.exp(-periods * Math.log1p(rate));
        }
        let low = -1;
        let high = Math.max(1, (face + coupon) / price);
        for (let pass = 0; pass < 100; pass++) {
            const middle = (low + high) / 2;
            if (presentValue(middle) > price) low = middle;
            else high = middle;
        }
        const rate = (low + high) / 2;
        return {
            coupon: round(coupon),
            current: ratio(annualCoupon) * face / price * 100,
            ytm: rate * frequency * 100,
            effective: Math.expm1(frequency * Math.log1p(rate)) * 100,
        };
    }

    function retirementTax(gross, exempt, years, prepaid) {
        if (exempt > gross) throw new RangeError('비과세 금액은 퇴직급여보다 클 수 없습니다.');
        const service = Math.min(years, 5) * 1e6
            + Math.min(Math.max(0, years - 5), 5) * 2e6
            + Math.min(Math.max(0, years - 10), 10) * 2.5e6
            + Math.max(0, years - 20) * 3e6;
        const converted = Math.max(0, gross - exempt - service) * 12 / years;
        const allowance = Math.min(converted, 8e6)
            + Math.min(Math.max(0, converted - 8e6), 62e6) * .60
            + Math.min(Math.max(0, converted - 70e6), 30e6) * .55
            + Math.min(Math.max(0, converted - 100e6), 200e6) * .45
            + Math.max(0, converted - 300e6) * .35;
        const base = won(converted - allowance);
        const income = tens(incomeTax(base) * years / 12 - prepaid);
        const local = tens(income / 10);
        return {base, income, local, net: gross - income - local};
    }

    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        101(values) {
            const [principal, rate, months, taxes] = numbers(values, 'principal', 'rate', 'months', 'taxes');
            const gross = values.method === 'monthly'
                ? principal * Math.expm1(months * Math.log1p(rate / 1200))
                : principal * rate * months / 1200;
            const taxAmount = gross * ratio(taxes);
            return {gross: round(gross), tax: round(taxAmount), net: round(gross - taxAmount), maturity: round(principal + gross - taxAmount)};
        },
        102(values) {
            const [start, end, years] = numbers(values, 'start', 'end', 'years');
            return {annual: Math.expm1((Math.log(end) - Math.log(start)) / years) * 100, change: (end / start - 1) * 100, multiple: end / start};
        },
        103(values) {
            const [start, loss] = numbers(values, 'start', 'loss');
            if (loss >= 100) return {value: 0, lost: round(start)};
            const value = start * (1 - ratio(loss));
            return {value: round(value), lost: round(start - value), recovery: loss / (1 - ratio(loss))};
        },
        104(values) {
            const [start, years, grossRate, expense] = numbers(values, 'start', 'years', 'grossRate', 'expense');
            const gross = 1 + ratio(grossRate);
            const without = start * gross ** years;
            const withFees = start * (gross * (1 - ratio(expense))) ** years;
            return {firstFee: round(start * gross * ratio(expense)), without: round(without), withFees: round(withFees), difference: round(without - withFees)};
        },
        105(values) {
            return bondYield(...numbers(values, 'face', 'price', 'yield', 'periods', 'frequency'));
        },
        106(values) {
            const [start, monthly, months, annually] = numbers(values, 'start', 'monthly', 'months', 'annually');
            const rate = Math.expm1(Math.log1p(ratio(annually)) / 12);
            const multiplier = values.timing === 'start' ? 1 + rate : 1;
            const balance = start * (1 + rate) ** months + monthly * growthSeries(months, rate) * multiplier;
            const invested = start + monthly * months;
            return {invested: round(invested), return: round(balance - invested), balance: round(balance)};
        },
        107(values) {
            const [expenses, income, assets, withdrawal] = numbers(values, 'expenses', 'income', 'assets', 'withdrawal');
            const gap = Math.max(0, expenses - income) * 12;
            const target = gap / ratio(withdrawal);
            return {gap: round(gap), target: round(target), remaining: round(Math.max(0, target - assets)), progress: target === 0 ? null : assets / target * 100};
        },
        108(values) {
            const [expense, income, years, annual, inflation, assets] = numbers(values, 'expense', 'income', 'years', 'annual', 'inflation', 'assets');
            const realMonthly = Math.expm1((Math.log1p(ratio(annual)) - Math.log1p(ratio(inflation))) / 12);
            const gap = Math.max(0, expense - income);
            const target = gap * discountSeries(years * 12, realMonthly);
            return {gap: round(gap), target: round(target), remaining: round(Math.max(0, target - assets)), real: ((1 + ratio(annual)) / (1 + ratio(inflation)) - 1) * 100};
        },
        109(values) {
            const [principal, oldRate, oldMonths, newRate, newMonths, fees] =
                numbers(values, 'principal', 'oldRate', 'oldMonths', 'newRate', 'newMonths', 'fees');
            const oldLoan = loan(principal, oldRate, oldMonths);
            const newLoan = loan(principal, newRate, newMonths);
            return {oldPayment: round(oldLoan.payment), newPayment: round(newLoan.payment),
                oldInterest: round(oldLoan.interest), newCost: round(newLoan.interest + fees),
                savings: round(oldLoan.interest - newLoan.interest - fees)};
        },
        110(values) {
            const [purchase, annual, months, exempt] = numbers(values, 'purchase', 'annual', 'months', 'exempt');
            if (exempt > months) throw new RangeError('수수료 면제 회차는 할부 기간보다 길 수 없습니다.');
            const totalCents = Math.round(purchase * 100);
            const regularCents = Math.floor(totalCents / months);
            const extraCents = totalCents % months;
            let remaining = totalCents;
            let fees = 0;
            const schedule = Array.from({length: months}, (_, index) => {
                const principalCents = regularCents + Number(index < extraCents);
                const feeCents = index < exempt ? 0 : Math.round(remaining * annual / 1200);
                remaining -= principalCents;
                fees += feeCents;
                return [index + 1, principalCents / 100, feeCents / 100, (principalCents + feeCents) / 100];
            });
            return {fees: fees / 100, total: (totalCents + fees) / 100, first: schedule[0][3], last: schedule.at(-1)[3], schedule};
        },
        111(values) {
            const [bonus, months, grossOther, averageTax, prior, localRatio, deductions] =
                numbers(values, 'bonus', 'months', 'grossOther', 'averageTax', 'prior', 'localRatio', 'deductions');
            const national = tens(averageTax * months - prior);
            const local = tens(national * ratio(localRatio));
            return {reference: round((grossOther + bonus) / months), national, local, net: bonus - national - local - deductions};
        },
        112(values) {
            const [bonus, base, taxableBonus] = numbers(values, 'bonus', 'base', 'taxableBonus');
            if (taxableBonus > bonus) throw new RangeError('과세표준 증가분은 세전 성과급보다 클 수 없습니다.');
            const national = won(incomeTax(base + taxableBonus) - incomeTax(base));
            const local = won(national / 10);
            return {national, local, remaining: bonus - national - local};
        },
        113(values) {
            const [current, next] = numbers(values, 'current', 'next');
            return {difference: round(next - current), rate: (next / current - 1) * 100};
        },
        114(values) {
            const [current, offer, currentExtras, offerExtras, currentCost, offerCost] =
                numbers(values, 'current', 'offer', 'currentExtras', 'offerExtras', 'currentCost', 'offerCost');
            const currentTotal = current + currentExtras - currentCost;
            const offerTotal = offer + offerExtras - offerCost;
            return {currentTotal: round(currentTotal), offerTotal: round(offerTotal),
                difference: round(offerTotal - currentTotal), rate: currentTotal > 0 ? (offerTotal / currentTotal - 1) * 100 : null};
        },
        115(values) {
            const [salary, total, active] = numbers(values, 'salary', 'total', 'active');
            if (active > total) throw new RangeError('급여를 받는 일수는 기준 일수보다 많을 수 없습니다.');
            return {daily: round(salary / total), fraction: active / total * 100, prorated: round(salary * active / total)};
        },
        116(values) {
            const [average, ordinary, days] = numbers(values, 'average', 'ordinary', 'days');
            const averageBasis = average * 70 / 100;
            const daily = Math.min(Math.ceil(averageBasis), ordinary);
            return {averageBasis, daily, total: daily * days};
        },
        117(values) {
            const [hourly, hours, overtime, night, holiday, over8, contractual] =
                numbers(values, 'hourly', 'hours', 'overtime', 'night', 'holiday', 'over8', 'contractual');
            if (night > hours || overtime + holiday + over8 > hours) throw new RangeError('각 근로시간은 기본급에 포함된 전체 근로시간보다 클 수 없습니다.');
            const base = hourly * hours;
            const extra = hourly * (.5 * (overtime + night + holiday) + over8);
            return {base: won(base), extra: won(extra), total: won(base + extra + contractual)};
        },
        118(values) {
            return retirementTax(...numbers(values, 'gross', 'exempt', 'years', 'prepaid'));
        },
        119(values) {
            const [rate, shift, perWeek, weeks, paidHours] = numbers(values, 'rate', 'shift', 'perWeek', 'weeks', 'paidHours');
            const hours = shift * perWeek * weeks;
            return {hours, base: round(hours * rate), extra: round(rate * paidHours), total: round((hours + paidHours) * rate)};
        },
        120(values) {
            const net = Number(values.net);
            const shield = net / 2 > 3e6 ? 3e6 + (net / 2 - 3e6) / 2 : Math.min(net, Math.max(2.5e6, net / 2));
            const attachable = won(net - shield);
            return {protected: net - attachable, attachable};
        },
        121(values) {
            const [income, deductions, credits, prepaid] = numbers(values, 'income', 'deductions', 'credits', 'prepaid');
            const base = Math.max(0, income - deductions);
            const assessed = won(incomeTax(base));
            const national = Math.max(0, assessed - credits);
            const localTaxEstimate = won(national / 10);
            return {base, assessed, national, localTaxEstimate, balance: national - prepaid};
        },
        122(values) {
            const [gross, exempt, rate, localRatio] = numbers(values, 'gross', 'exempt', 'rate', 'localRatio');
            if (exempt > gross) throw new RangeError('비과세 금액은 지급액보다 클 수 없습니다.');
            const base = gross - exempt;
            const national = tens(base * ratio(rate));
            const local = tens(national * ratio(localRatio));
            return {base, national, local, withheld: national + local, net: gross - national - local};
        },
        123(values) {
            const [revenue, costs, fixed, fees] = numbers(values, 'revenue', 'costs', 'fixed', 'fees');
            const expenses = costs + fixed + fees;
            return {expenses: round(expenses), profit: round(revenue - expenses), margin: revenue === 0 ? null : (revenue - expenses) / revenue * 100};
        },
        124(values) {
            const [price, cost, selling] = numbers(values, 'price', 'cost', 'selling');
            const profit = price - cost - selling;
            return {profit: round(profit), margin: profit / price * 100, markup: cost > 0 ? profit / cost * 100 : null};
        },
        125(values) {
            const [price, variable, fixed] = numbers(values, 'price', 'variable', 'fixed');
            const unit = price - variable;
            const pieces = fixed === 0 ? 0 : unit > 0 ? Math.ceil(fixed / unit) : null;
            return {unit: round(unit), pieces, revenue: pieces === null ? null : round(pieces * price)};
        },
        126(values) {
            const [cost, fixed, margin, fee] = numbers(values, 'cost', 'fixed', 'margin', 'fee');
            const remaining = 1 - ratio(margin + fee);
            if (remaining <= 0) throw new RangeError('목표 마진율과 수수료율의 합은 100% 미만이어야 합니다.');
            const price = Math.ceil(((cost + fixed) / remaining) * 100) / 100;
            return {price, platform: round(price * ratio(fee)), profit: round(price * (1 - ratio(fee)) - cost - fixed)};
        },
        127(values) {
            const [price, shipping, cost, rate, fixed, taxes] = numbers(values, 'price', 'shipping', 'cost', 'rate', 'fixed', 'taxes');
            const fee = price * ratio(rate) + fixed;
            const charge = fee * ratio(taxes);
            return {fee: round(fee), feeTax: round(charge), settlement: round(price - fee - charge), profit: round(price - fee - charge - shipping - cost)};
        },
        128(values) {
            const [purchase, rate, freight, insurance, dutyRate] = numbers(values, 'purchase', 'rate', 'freight', 'insurance', 'dutyRate');
            const threshold = values.clearance === 'us' ? 200 : values.clearance === 'ordinary' ? 150 : 0;
            const base = won(purchase * rate + freight + insurance);
            const dutiable = purchase > threshold;
            const duty = dutiable ? tens(base * ratio(dutyRate)) : 0;
            const vat = dutiable ? tens((base + duty) * .1) : 0;
            return {base, duty, vat, tax: duty + vat, total: base + duty + vat};
        },
        129(values) {
            const [price, fx, freight, insurance, dutyRate, vatRate, fees, units] =
                numbers(values, 'price', 'fx', 'freight', 'insurance', 'dutyRate', 'vatRate', 'fees', 'units');
            const customsBase = price * fx + freight + insurance;
            const duty = customsBase * ratio(dutyRate);
            const vat = (customsBase + duty) * ratio(vatRate);
            const total = customsBase + duty + vat + fees;
            return {customsBase: round(customsBase), duty: round(duty), vat: round(vat), total: round(total), perUnit: round(total / units)};
        },
        130(values) {
            const [price, quantity] = numbers(values, 'price', 'quantity');
            if (!Number.isSafeInteger(price) || !Number.isSafeInteger(quantity)) {
                throw new RangeError('금액과 수량에는 정수를 입력해 주세요.');
            }
            const amount = BigInt(price) * BigInt(quantity);
            const included = values.mode === 'total';
            const tax = (amount + 5n) / (included ? 11n : 10n);
            const total = included ? amount : amount + tax;
            if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
                throw new RangeError('총액이 계산 가능한 범위를 넘었습니다.');
            }
            return {supply: Number(included ? amount - tax : amount), tax: Number(tax), total: Number(total)};
        },
    });
})();
