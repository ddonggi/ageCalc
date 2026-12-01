(function () {
  'use strict';

  const asNumbers = (values, ...keys) => keys.map((key) => Number(values[key]));
  const percent = (value) => value / 100;
  const won = (value) => Math.round(value);
  const money = (value) => Math.round(value * 100) / 100;
  const perMonth = (annualPercent) => percent(annualPercent) / 12;
  const dayNumber = (value) => Date.parse(value + 'T00:00:00Z') / 86400000;
  const pyeongSquareMeters = 400 / 121;

  function annuityFactor(rate, periods) {
    if (rate === 0) return periods;
    return -Math.expm1(-periods * Math.log1p(rate)) / rate;
  }

  function amortization(principal, rate, months, grace, method) {
    if (grace >= months || months < 1 || months > 600) throw new RangeError('거치 기간은 전체 대출 기간보다 짧아야 합니다.');
    const regular = principal / annuityFactor(rate, months - grace);
    const fixedPrincipal = principal / (months - grace);
    const schedule = [];
    let balance = principal;
    let interest = 0;
    for (let month = 1; month <= months; month += 1) {
      const interestPart = balance * rate;
      let principalPart = 0;
      if (month === months) {
        principalPart = balance;
      } else if (month > grace) {
        principalPart = method === 'principal' ? fixedPrincipal : regular - interestPart;
      }
      balance = Math.max(0, balance - principalPart);
      interest += interestPart;
      schedule.push([month, money(principalPart + interestPart), money(principalPart), money(interestPart), money(balance)]);
    }
    return {
      first: schedule[0][1],
      postGrace: schedule[grace][1],
      last: schedule.at(-1)[1],
      interest: money(interest),
      total: money(principal + interest),
      schedule,
    };
  }

  function installments(values, method, withGrace = false) {
    const [principal, annual, months, grace] = asNumbers(values, 'principal', 'annual', 'months', 'grace');
    return amortization(principal, perMonth(annual), months, withGrace ? grace : 0, method);
  }

  function tieredAmount(base, brackets, rates) {
    let amount = 0;
    let lower = 0;
    for (let index = 0; index < rates.length; index += 1) {
      const upper = brackets[index] ?? Infinity;
      amount += Math.max(0, Math.min(base, upper) - lower) * rates[index];
      if (base <= upper) break;
      lower = upper;
    }
    return amount;
  }

  function progressiveTax(base, brackets, rates) {
    return tieredAmount(base, brackets, rates.map(percent));
  }

  function residentialBill(kwh, voltage, season, fuelRate) {
    const [lower, upper] = season === 'summer' ? [300, 450] : [200, 400];
    const highVoltage = voltage === 'high';
    const [low, middle, high, superuser] = highVoltage ? [105, 174, 242.3, 593.3] : [120, 214.6, 307.3, 736.2];
    const [baseLow, baseMiddle, baseHigh] = highVoltage ? [730, 1260, 6060] : [910, 1600, 7300];
    const base = kwh <= lower ? baseLow : kwh <= upper ? baseMiddle : baseHigh;
    const tiered = tieredAmount(kwh, season === 'standard' ? [lower, upper] : [lower, upper, 1000],
      season === 'standard' ? [low, middle, high] : [low, middle, high, superuser]);
    const energy = Math.floor(tiered + 1e-8);
    const climate = Math.floor(kwh * 9);
    const fuel = Math.floor(kwh * fuelRate);
    const subtotal = Math.max(1000, base + energy + climate + fuel);
    const vat = won(subtotal * 0.1);
    const fund = Math.floor(subtotal * 0.027 / 10) * 10;
    const total = Math.floor((subtotal + vat + fund) / 10) * 10;
    return { base, energy, climate, fuel, vat, fund, total };
  }

  function subscriptionScore(months) {
    if (months < 6) return 1;
    return Math.min(17, Math.floor(months / 12) + 2);
  }

  const housingBrackets = [60000000, 150000000, 300000000];
  const incomeBrackets = [14000000, 50000000, 88000000, 150000000, 300000000, 500000000, 1000000000];

  globalThis.AgeCalc100 ??= {};
  Object.assign(globalThis.AgeCalc100, {
    16(values) {
      const [principal, annual, months] = asNumbers(values, 'principal', 'annual', 'months');
      const monthlyInterest = principal * perMonth(annual);
      const interest = monthlyInterest * months;
      return { monthlyInterest, interest, total: principal + interest };
    },
    17: (values) => installments(values, values.method, true),
    18: (values) => installments(values, 'fixed'),
    19: (values) => installments(values, 'principal'),
    20(values) {
      const [repayment, rate, chargedDays, elapsedDays] = asNumbers(values, 'repayment', 'rate', 'chargedDays', 'elapsedDays');
      const fraction = chargedDays ? Math.max(0, chargedDays - elapsedDays) / chargedDays : 0;
      const fee = repayment * percent(rate) * fraction;
      return { fee, portion: fraction * 100, total: repayment + fee };
    },
    21(values) {
      const [income, current, requested, annual, stress, years, ceiling] = asNumbers(
        values, 'income', 'current', 'requested', 'annual', 'stress', 'years', 'ceiling',
      );
      const factor = annuityFactor(perMonth(annual + stress), years * 12);
      const newAnnual = requested / factor * 12;
      const available = Math.max(0, income * percent(ceiling) - current);
      return { dsr: (current + newAnnual) / income * 100, newAnnual: won(newAnnual), available: won(available), cap: won(available / 12 * factor) };
    },
    22(values) {
      const [price, requested, existing, ceiling, fixedCap] = asNumbers(values, 'price', 'requested', 'existing', 'ceiling', 'fixedCap');
      const theoretical = Math.max(0, price * percent(ceiling) - existing);
      return { ltv: (requested + existing) / price * 100, cap: won(fixedCap > 0 ? Math.min(fixedCap, theoretical) : theoretical) };
    },
    23(values) {
      const [principal, annual, years, frequency, contribution] = asNumbers(
        values, 'principal', 'annual', 'years', 'frequency', 'contribution',
      );
      const periods = frequency * years;
      const rate = percent(annual) / frequency;
      const gain = Math.expm1(periods * Math.log1p(rate));
      const deposits = principal + contribution * periods;
      const total = principal * (1 + gain) + contribution * (rate === 0 ? periods : gain / rate);
      return { deposits, interest: total - deposits, total };
    },
    24(values) {
      const [buy, sell, quantity, costs, dividends] = asNumbers(values, 'buy', 'sell', 'quantity', 'costs', 'dividends');
      const costBasis = buy * quantity;
      const proceeds = sell * quantity + dividends;
      const profit = proceeds - costBasis - costs;
      return { costBasis, proceeds, profit, returnRate: profit / costBasis * 100 };
    },
    25(values) {
      const [oldPrice, oldShares, newPrice, newShares, costs] = asNumbers(values, 'oldPrice', 'oldShares', 'newPrice', 'newShares', 'costs');
      const shares = oldShares + newShares;
      const total = oldPrice * oldShares + newPrice * newShares + costs;
      return { shares, total, average: total / shares };
    },
    26(values) {
      const [price, shares, dividend, payments, taxRate] = asNumbers(values, 'price', 'shares', 'dividend', 'payments', 'taxRate');
      const yearlyPerShare = dividend * payments;
      const gross = shares * yearlyPerShare;
      const tax = gross * percent(taxRate);
      return { gross, tax, net: gross - tax, yieldRate: yearlyPerShare / price * 100 };
    },
    27(values) {
      const [amount, rate, charge] = asNumbers(values, 'amount', 'rate', 'charge');
      const gross = amount * rate;
      const base = values.base.trim().toUpperCase();
      const quote = values.quote.trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(base) || !/^[A-Z]{3}$/.test(quote)) {
        throw new RangeError('통화 코드는 USD, KRW처럼 영문 세 글자로 입력해 주세요.');
      }
      if (base === quote && rate !== 1) throw new RangeError('통화가 같을 때는 환율에 1을 입력해 주세요.');
      const fee = gross * percent(charge);
      return { gross, fee, reverse: 1 / rate, pair: base + ' → ' + quote, asOf: values.asOf || null, total: gross - fee };
    },
    28(values) {
      const [deposit, newDeposit, newRent, rate, baseRate] = asNumbers(values, 'deposit', 'newDeposit', 'newRent', 'rate', 'baseRate');
      const converted = deposit - newDeposit;
      if (converted <= 0) throw new RangeError('전세보증금보다 낮은 월세 보증금을 입력해 주세요.');
      const legalRate = Math.min(10, baseRate + 2);
      return {
        converted,
        monthly: won(converted * percent(rate) / 12),
        observed: newRent * 12 / converted * 100,
        legalRate,
        legalMonthly: Math.floor(converted * percent(legalRate) / 12),
      };
    },
    29(values) {
      const [payment, months, rate, taxes] = asNumbers(values, 'payment', 'months', 'rate', 'taxes');
      const principal = payment * months;
      const earningMonths = (months * (months - 1) / 2) + months * Number(values.timing);
      const interest = payment * perMonth(rate) * earningMonths;
      const tax = interest * percent(taxes);
      return { principal, interest, tax, total: principal + interest - tax };
    },
    30(values) {
      const [amount, oldIndex, newIndex] = asNumbers(values, 'amount', 'oldIndex', 'newIndex');
      const factor = newIndex / oldIndex;
      return { priceChange: (factor - 1) * 100, equivalent: amount * factor, priorValue: amount / factor };
    },
    31(values) {
      const area = Number(values.area);
      const fromPyeong = values.unit === 'pyeong';
      const squareMeters = fromPyeong ? area * pyeongSquareMeters : area;
      return { squareMeters, pyeong: squareMeters / pyeongSquareMeters };
    },
    32(values) {
      const [area, unitRate, usage, reserve, extra] = asNumbers(values, 'area', 'unitRate', 'usage', 'reserve', 'extra');
      const common = won(area * unitRate);
      const monthly = common + usage + reserve + extra;
      return { common, monthly: won(monthly), yearly: won(monthly * 12) };
    },
    33(values) {
      const [price, customRate, addRate, reduction] = asNumbers(values, 'price', 'customRate', 'addRate', 'reduction');
      const standard = price <= 600000000 ? 1 : price >= 900000000 ? 3 : (price / 100000000 * 2 / 3) - 3;
      // The statutory middle-band formula rounds the ratio to four decimal places.
      const rate = values.mode === 'custom' ? customRate : Math.round(standard * 100) / 100;
      const acquisition = Math.max(0, price * percent(rate) - reduction);
      const additional = price * percent(addRate + (values.mode === 'standard' ? rate * 0.1 : 0));
      return { rate, acquisition: won(acquisition), additional: won(additional), total: won(acquisition + additional) };
    },
    34(values) {
      const [sale, cost, expense, special, deduction, surcharge] = asNumbers(
        values, 'sale', 'cost', 'expense', 'special', 'deduction', 'surcharge',
      );
      const gain = sale - cost - expense;
      const base = Math.max(0, gain - special - deduction);
      const national = won(progressiveTax(base, incomeBrackets, [6, 15, 24, 35, 38, 40, 42, 45]) + base * percent(surcharge));
      const local = won(national * 0.1);
      return { gain: won(gain), base: won(base), national, local, total: national + local };
    },
    35(values) {
      const [price, precedingBase, urbanRate] = asNumbers(values, 'price', 'precedingBase', 'urbanRate');
      const single = values.housing === 'single';
      const ratio = single ? (price <= 300000000 ? 43 : price <= 600000000 ? 44 : 45) : 60;
      const uncappedBase = price * percent(ratio);
      const base = precedingBase > 0 ? Math.min(uncappedBase, precedingBase * 1.05) : uncappedBase;
      const rates = single && price <= 900000000 ? [0.05, 0.1, 0.2, 0.35] : [0.1, 0.15, 0.25, 0.4];
      const tax = won(progressiveTax(base, housingBrackets, rates));
      const urban = won(base * percent(urbanRate));
      const education = won(tax * 0.2);
      return { ratio, base: won(base), tax, urban, education, total: tax + urban + education };
    },
    36(values) {
      const [price, propertyDeduction, credit, capDeduction] = asNumbers(values, 'price', 'propertyDeduction', 'credit', 'capDeduction');
      const base = Math.max(0, price - (values.housing === 'single' ? 1200000000 : 900000000)) * 0.6;
      const brackets = [300000000, 600000000, 1200000000, 2500000000, 5000000000, 9400000000];
      const rates = values.housing === 'three' ? [0.5, 0.7, 1, 2, 3, 4, 5] : [0.5, 0.7, 1, 1.3, 1.5, 2, 2.7];
      const calculated = won(progressiveTax(base, brackets, rates));
      const appliedCredit = values.housing === 'single' ? percent(credit) : 0;
      const national = won(Math.max(0, (calculated - propertyDeduction) * (1 - appliedCredit) - capDeduction));
      const special = won(national * 0.2);
      return { base: won(base), calculated, national, special, total: national + special };
    },
    37(values) {
      const [amount, rent, feeRate, vatRate] = asNumbers(values, 'amount', 'rent', 'feeRate', 'vatRate');
      const sale = values.transaction === 'sale';
      const rentRatio = amount + rent * 100 < 50000000 ? 70 : 100;
      const basis = sale ? amount : amount + rent * rentRatio;
      const bands = sale
        ? [[50000000, 0.6, 250000], [200000000, 0.5, 800000], [900000000, 0.4], [1200000000, 0.5], [1500000000, 0.6], [Infinity, 0.7]]
        : [[50000000, 0.5, 200000], [100000000, 0.4, 300000], [600000000, 0.3], [1200000000, 0.4], [1500000000, 0.5], [Infinity, 0.6]];
      const [, maximumRate, maximumFee = Infinity] = bands.find(([upper]) => basis < upper);
      if (feeRate > maximumRate) throw new RangeError('입력한 협의 요율이 서울 주택 중개보수 상한을 초과합니다.');
      const max = won(Math.min(basis * percent(maximumRate), maximumFee));
      const fee = feeRate > 0 ? won(Math.min(basis * percent(feeRate), maximumFee)) : max;
      const vat = won(fee * percent(vatRate));
      return { basis: won(basis), maximumRate, max, fee, vat, total: fee + vat };
    },
    38(values) {
      const [deposit, firstRate, nextRate] = asNumbers(values, 'deposit', 'firstRate', 'nextRate');
      const start = dayNumber(values.start);
      const end = dayNumber(values.end);
      const change = values.change ? dayNumber(values.change) : end + 1;
      if (end < start || change < start || change > end + 1) throw new RangeError('마지막 지연일과 새 이율 적용일을 확인해 주세요.');
      const firstDays = change - start;
      const nextDays = end + 1 - change;
      const interest = won(deposit * (firstDays * percent(firstRate) + nextDays * percent(nextRate)) / 365);
      return { days: firstDays + nextDays, interest, total: deposit + interest };
    },
    39(values) {
      const [price, buying, rent, vacant, operating, loan, debtService] = asNumbers(
        values, 'price', 'buying', 'rent', 'vacant', 'operating', 'loan', 'debtService',
      );
      const invested = price + buying;
      if (loan >= invested) throw new RangeError('대출 원금은 매입가와 부대비용의 합계보다 적어야 합니다.');
      const income = rent * (12 - vacant);
      const net = income - operating;
      const cashFlow = net - debtService;
      return { income, net, netYield: net / invested * 100, cashFlow, equityYield: cashFlow / (invested - loan) * 100 };
    },
    40(values) {
      const [noHouse, dependents, months, spouse] = asNumbers(values, 'noHouse', 'dependents', 'months', 'spouse');
      const housing = values.eligible === 'yes' ? Math.min(32, (Math.floor(noHouse / 12) + 1) * 2) : 0;
      const family = Math.min(35, (dependents + 1) * 5);
      const account = Math.min(17, subscriptionScore(months) + (values.spouse ? Math.min(3, subscriptionScore(spouse / 2)) : 0));
      return { housing, family, account, total: housing + family + account };
    },
    79(values) {
      const [cc, age] = asNumbers(values, 'cc', 'age');
      const ev = values.car === 'ev';
      if (!ev && cc < 1) throw new RangeError('배기량을 1cc 이상 입력해 주세요.');
      const amount = ev ? 100000 : cc * (cc <= 1000 ? 80 : cc <= 1600 ? 140 : 200);
      const discount = ev ? 0 : Math.min(50, Math.max(0, age - 2) * 5);
      const carTax = won(amount * (1 - percent(discount)));
      const education = won(carTax * 0.3);
      return { discount, carTax, education, total: carTax + education };
    },
    80(values) {
      const [price, discount, extras] = asNumbers(values, 'price', 'discount', 'extras');
      const rate = { passenger: 7, compact: 4, commercial: 4, other: 5, motorcycle: 2 }[values.car];
      const tax = Math.max(0, won(price * percent(rate)) - discount);
      return { rate, tax, total: won(tax + extras) };
    },
    91(values) {
      const [kwh, fuelRate] = asNumbers(values, 'kwh', 'fuelRate');
      return residentialBill(kwh, values.voltage, values.season, fuelRate);
    },
    92(values) {
      const [watts, hours, days, kwh, fuelRate] = asNumbers(values, 'watts', 'hours', 'days', 'kwh', 'fuelRate');
      const addedKwh = watts / 1000 * hours * days;
      const before = residentialBill(kwh, values.voltage, values.season, fuelRate).total;
      const after = residentialBill(kwh + addedKwh, values.voltage, values.season, fuelRate).total;
      return { addedKwh, before, after, extra: after - before };
    },
    93(values) {
      const [usage, correction, heating, unitPrice, basic, replacement] = asNumbers(
        values, 'usage', 'correction', 'heating', 'unitPrice', 'basic', 'replacement',
      );
      const usedEnergy = usage * correction * heating;
      const metered = won(usedEnergy * unitPrice);
      const vat = won((metered + basic + replacement) * 0.1);
      return { usedEnergy, metered, vat, total: metered + basic + replacement + vat };
    },
    94(values) {
      const [usage, waterRate, sewerRate, burdenRate, basic] = asNumbers(
        values, 'usage', 'waterRate', 'sewerRate', 'burdenRate', 'basic',
      );
      const water = won(usage * waterRate);
      const sewer = won(usage * sewerRate);
      const burden = won(usage * burdenRate);
      return { water, sewer, burden, total: water + sewer + burden + basic };
    },
  });
}());
