(() => {
    'use strict';

    const n = (fields, id) => Number(fields[id]);
    const withReserve = (quantity, fields) => quantity * (100 + n(fields, 'extra')) / 100;
    const orderedUnits = value => {
        const integer = Math.round(value);
        const nearInteger = Math.abs(value - integer) <= Number.EPSILON * 4 * Math.abs(value);
        return nearInteger ? integer : Math.ceil(value);
    };

    function positive(value) {
        if (!(value > 0)) throw new RangeError();
        return value;
    }

    function cashFlows(input) {
        const entries = String(input).normalize('NFKC').trim().split(/;|\r\n|[\n\r]/);
        if (entries.length < 1 || entries.length > 61) throw new RangeError();
        return entries.map(entry => {
            const amount = entry.trim().replace(/^−/, '-');
            if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(amount)) throw new RangeError();
            const value = Number(amount.replace(',', '.'));
            if (Math.abs(value) > 1e12) throw new RangeError();
            return value;
        });
    }

    const locales = ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN'];
    const messages = {
        noSignChange: [
            '첫 현금흐름이 지출이어야 하며 적어도 한 번의 유입이 필요합니다.',
            'Start with an outflow and include at least one inflow.',
            '最初は支出とし、収入を少なくとも1回入力してください。',
            'Empieza con una salida e incluye al menos una entrada.',
            'Comece com uma saída e inclua ao menos uma entrada.',
            '首项应为流出，且至少有一笔流入。',
        ],
        multipleSigns: [
            '현금흐름의 부호가 여러 번 바뀌어 내부수익률을 하나로 제시할 수 없습니다.',
            'Repeated sign changes can lead to several IRRs or none.',
            '符号が何度も変わる場合、内部収益率が複数生じるか、存在しないことがあります。',
            'Varios cambios de signo pueden dar lugar a varias TIR o a ninguna.',
            'Várias trocas de sinal podem resultar em várias TIRs ou em nenhuma.',
            '现金流多次变号时，内部收益率可能有多个，也可能不存在。',
        ],
        outOfRange: [
            '지원 범위에서 내부수익률을 찾을 수 없습니다.',
            'The IRR is outside the supported range.',
            '対応する範囲内に内部収益率がありません。',
            'La TIR queda fuera del intervalo admitido.',
            'A TIR está fora do intervalo aceito.',
            '内部收益率超出支持范围。',
        ],
        unrecovered: [
            '입력한 기간 안에 투자금을 회수하지 못합니다.',
            'The investment is unrecovered within the periods entered.',
            '入力した期間内に投資額を回収できません。',
            'La inversión queda sin recuperar en los períodos indicados.',
            'O investimento ainda não foi recuperado nos períodos informados.',
            '在输入的期数内尚未收回投资。',
        ],
    };
    function message(key, locale) {
        const labels = messages[key];
        return labels[locales.indexOf(locale)] ?? labels[locales.indexOf(locale?.split('-')[0])] ?? labels[1];
    }

    // Horner evaluation keeps each step bounded. Below a factor of one, evaluate
    // NPV times the last period's growth factor, which has the same sign as NPV.
    function npvSign(flows, factor, atBoundary = false) {
        const evaluate = values => factor < 1
            ? values.reduce((total, flow) => total * factor + flow, 0)
            : values.reduceRight((total, flow) => total / factor + flow, 0);
        const value = evaluate(flows);
        if (atBoundary && Math.abs(value) <= 4 * Number.EPSILON * evaluate(flows.map(Math.abs))) return 0;
        return Math.sign(value);
    }

    function internalRate(flows, locale) {
        if (flows[0] >= 0 || !flows.some(flow => flow > 0)) {
            return {irr: null, status: message('noSignChange', locale)};
        }
        const signs = flows.filter(flow => flow !== 0).map(Math.sign);
        if (signs.some((sign, index) => sign < 0 && signs[index - 1] > 0)) {
            return {irr: null, status: message('multipleSigns', locale)};
        }

        // Exactly one sign change makes the positive discount-factor root unique.
        let low = 0.0001;
        let high = 101;
        const activeFlows = flows.slice(0, flows.findLastIndex(flow => flow !== 0) + 1);
        const lowSign = npvSign(activeFlows, low, true);
        const highSign = npvSign(activeFlows, high, true);
        if (lowSign < 0 || highSign > 0) return {irr: null, status: message('outOfRange', locale)};
        if (lowSign === 0) return {irr: -99.99, status: null};
        if (highSign === 0) return {irr: 10000, status: null};
        for (let iteration = 0; iteration < 64; iteration++) {
            const middle = (low + high) / 2;
            const sign = npvSign(activeFlows, middle);
            if (sign === 0 || middle === low || middle === high) {
                return {irr: (middle - 1) * 100, status: null};
            }
            if (sign > 0) low = middle;
            else high = middle;
        }
        return {irr: ((low + high) / 2 - 1) * 100, status: null};
    }

    function bulk(v) {
        const volume = withReserve(n(v, 'area') * n(v, 'depth') / 100, v);
        const mass = volume * n(v, 'density');
        return {volume, mass, tonnes: mass / 1000};
    }

    function coveredArea(v) {
        if (n(v, 'openings') > n(v, 'area')) throw new RangeError();
        const net = (n(v, 'area') - n(v, 'openings')) * n(v, 'layers');
        return {net, order: withReserve(net, v)};
    }

    globalThis.AgeCalc100 ??= {};
    Object.assign(globalThis.AgeCalc100, {
        461(v) {
            const [initial, ...later] = cashFlows(v.flows);
            const factor = 1 + n(v, 'rate') / 100;
            if (!later.length || factor <= 0) throw new RangeError();
            const presentValue = later.reduce((total, amount, index) => total + amount / factor ** (index + 1), 0);
            return {npv: initial + presentValue, presentValue};
        },
        462(v, locale) {
            return internalRate(cashFlows(v.flows), locale);
        },
        463(v) {
            const cost = positive(n(v, 'cost'));
            const profit = n(v, 'proceeds') - cost;
            return {profit, roi: 100 * profit / cost};
        },
        464(v, locale) {
            const cost = positive(n(v, 'cost'));
            const roundingTolerance = Number.EPSILON * 4 * cost;
            let shortfall = cost;
            for (const [index, amount] of cashFlows(v.flows).entries()) {
                if (amount > 0 && shortfall - amount <= roundingTolerance) {
                    return {payback: index + Math.min(1, shortfall / amount), shortfall: 0, status: null};
                }
                shortfall -= amount;
            }
            return {payback: null, shortfall, status: message('unrecovered', locale)};
        },
        465(v) {
            const average = positive((n(v, 'opening') + n(v, 'closing')) / 2);
            return {average, roe: 100 * n(v, 'income') / average};
        },
        466(v) {
            const average = positive((n(v, 'opening') + n(v, 'closing')) / 2);
            return {average, roa: 100 * n(v, 'income') / average};
        },
        467(v) {
            return {per: n(v, 'price') / positive(n(v, 'eps'))};
        },
        468(v) {
            return {pbr: n(v, 'price') / positive(n(v, 'book'))};
        },
        469(v) {
            const ordinary = n(v, 'income') - n(v, 'preference');
            return {ordinary, eps: ordinary / positive(n(v, 'shares'))};
        },
        470(v) {
            const ebitda = n(v, 'income') + n(v, 'interest') + n(v, 'taxes')
                + n(v, 'depreciation') + n(v, 'amortization');
            const revenue = n(v, 'revenue');
            return {ebitda, margin: revenue > 0 ? 100 * ebitda / revenue : null};
        },
        471: bulk,
        472: bulk,
        473(v) {
            const volume = n(v, 'length') * n(v, 'width') * n(v, 'thickness') * n(v, 'count') / 1e6;
            return {volume, liters: volume * 1000, boardFeet: volume / 0.002359737216};
        },
        474(v) {
            const gap = n(v, 'gap');
            const rows = orderedUnits((n(v, 'width') * 1000 + gap) / (n(v, 'boardWidth') + gap));
            const base = rows * orderedUnits(n(v, 'length') / n(v, 'boardLength'));
            return {rows, base, boards: orderedUnits(withReserve(base, v))};
        },
        475(v) {
            const length = n(v, 'length');
            const bays = orderedUnits(length / n(v, 'spacing'));
            return {bays, posts: bays + 1, railPieces: bays * n(v, 'railsPerBay'), actualSpacing: length / bays};
        },
        476(v) {
            const {net, order} = coveredArea(v);
            return {net, order, boards: orderedUnits(order / (n(v, 'boardLength') * n(v, 'boardWidth')))};
        },
        477(v) {
            const {net, order} = coveredArea(v);
            return {net, order, packs: orderedUnits(order / n(v, 'packArea'))};
        },
        478(v) {
            const length = n(v, 'tileLength');
            const width = n(v, 'tileWidth');
            const joint = n(v, 'jointWidth');
            const cell = (length + joint) * (width + joint);
            const fraction = joint * (length + width + joint) / cell;
            const volume = withReserve(n(v, 'area') * fraction * n(v, 'jointDepth'), v);
            const mass = volume * n(v, 'density');
            return {volume, mass, packs: orderedUnits(mass / n(v, 'packWeight'))};
        },
        479(v) {
            const crossSection = n(v, 'jointWidth') * n(v, 'jointDepth');
            const volume = withReserve(n(v, 'length') * crossSection, v);
            const cartridge = n(v, 'cartridge');
            return {volume, cartridges: orderedUnits(volume / cartridge), coverage: cartridge / crossSection};
        },
        480(v) {
            const mixed = withReserve(n(v, 'area') * n(v, 'thickness'), v);
            const hardener = mixed * n(v, 'hardenerParts') / (n(v, 'resinParts') + n(v, 'hardenerParts'));
            return {mixed, resin: mixed - hardener, hardener};
        },
    });
})();
