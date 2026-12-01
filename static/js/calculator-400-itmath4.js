(() => {
    'use strict';

    const invalid = () => { throw new RangeError(); };

    function number(text) {
        if ((typeof text !== 'string' && typeof text !== 'number') || !String(text).trim()) invalid();
        const value = Number(text);
        if (!Number.isFinite(value)) invalid();
        return value;
    }

    function integer(text, min, max) {
        const value = number(text);
        if (!Number.isInteger(value) || value < min || value > max) invalid();
        return value;
    }

    const digits = '0123456789abcdefghijklmnopqrstuvwxyz';

    function parseInteger(text, radix) {
        const source = String(text ?? '').trim().toLowerCase();
        if (!/^[+-]?[a-z0-9]{1,256}$/.test(source)) invalid();
        const negative = source.startsWith('-');
        let result = 0n;
        for (const digit of source.replace(/^[+-]/, '')) {
            const value = digits.indexOf(digit);
            if (value >= radix) invalid();
            result = result * BigInt(radix) + BigInt(value);
        }
        return negative ? -result : result;
    }

    function baseConversion(v) {
        const radix = integer(v.radix, 2, 36);
        const target = integer(v.target, 2, 36);
        const value = parseInteger(v.value, radix);
        return {converted: value.toString(target), binary: value.toString(2), decimal: value.toString(), hex: value.toString(16).toUpperCase()};
    }

    function bitwise(v) {
        const width = integer(v.width, 8, 64);
        const radix = integer(v.radix, 2, 36);
        const a = BigInt.asUintN(width, parseInteger(v.a, radix));
        let result;
        if (v.op === 'not') {
            result = ~a;
        } else if (v.op === 'left' || v.op === 'right') {
            const amount = BigInt(integer(v.shift, 0, width));
            result = v.op === 'left' ? a << amount : a >> amount;
        } else {
            const b = BigInt.asUintN(width, parseInteger(v.b, radix));
            if (v.op === 'and') result = a & b;
            else if (v.op === 'or') result = a | b;
            else if (v.op === 'xor') result = a ^ b;
            else invalid();
        }
        const unsigned = BigInt.asUintN(width, result);
        return {
            binary: unsigned.toString(2).padStart(width, '0'),
            hex: unsigned.toString(16).toUpperCase().padStart(Math.ceil(width / 4), '0'),
            unsigned: unsigned.toString(), signed: BigInt.asIntN(width, unsigned).toString(),
        };
    }

    function parseIPv4(text) {
        const parts = text.split('.');
        if (parts.length !== 4 || parts.some(part => !/^(?:0|[1-9]\d{0,2})$/.test(part) || Number(part) > 255)) invalid();
        return parts.reduce((value, part) => (value << 8n) + BigInt(part), 0n);
    }

    function parseIPv6(text) {
        if (text.includes('.')) {
            const colon = text.lastIndexOf(':');
            const address = parseIPv4(text.slice(colon + 1));
            text = text.slice(0, colon + 1) + (address >> 16n).toString(16) + ':' + (address & 65535n).toString(16);
        }
        const sides = text.split('::');
        if (sides.length > 2) invalid();
        const left = sides[0] ? sides[0].split(':') : [];
        const right = sides[1] ? sides[1].split(':') : [];
        const total = left.length + right.length;
        if (sides.length === 1 ? total !== 8 : total >= 8) invalid();
        const groups = [...left, ...Array(8 - total).fill('0'), ...right];
        if (groups.some(group => !/^[a-f0-9]{1,4}$/i.test(group))) invalid();
        return groups.reduce((value, group) => (value << 16n) + BigInt('0x' + group), 0n);
    }

    function ipv4(value) {
        return [24n, 16n, 8n, 0n].map(shift => (value >> shift & 255n).toString()).join('.');
    }

    function ipv6(value) {
        const groups = Array.from({length: 8}, (_, index) => (value >> BigInt(112 - index * 16) & 65535n).toString(16));
        let bestStart = -1;
        let bestLength = 1;
        for (let index = 0; index < groups.length;) {
            if (groups[index] !== '0') {
                index += 1;
                continue;
            }
            const start = index;
            while (groups[index] === '0') index += 1;
            if (index - start > bestLength) {
                bestStart = start;
                bestLength = index - start;
            }
        }
        if (bestStart < 0) return groups.join(':');
        return groups.slice(0, bestStart).join(':') + '::' + groups.slice(bestStart + bestLength).join(':');
    }

    function subnet(v) {
        const match = /^([0-9a-f:.]+)\/(\d{1,3})$/i.exec(v.cidr.trim());
        if (!match) invalid();
        const isV6 = match[1].includes(':');
        const bits = isV6 ? 128 : 32;
        const prefix = integer(match[2], 0, bits);
        const address = isV6 ? parseIPv6(match[1]) : parseIPv4(match[1]);
        const total = 1n << BigInt(bits - prefix);
        const mask = (1n << BigInt(bits)) - total;
        const network = address & mask;
        const last = network + total - 1n;
        const format = isV6 ? ipv6 : ipv4;
        const outputs = {network: format(network) + '/' + prefix, first: format(network), last: format(last), total: total.toString()};
        if (!isV6) {
            const reserved = prefix < 31 ? 1n : 0n;
            outputs.mask = ipv4(mask);
            if (reserved) outputs.broadcast = ipv4(last);
            outputs.hosts = (total - 2n * reserved).toString();
            outputs.usable = ipv4(network + reserved) + ' – ' + ipv4(last - reserved);
        }
        return outputs;
    }

    function raid(v) {
        const count = integer(v.count, 2, 128);
        const capacity = number(v.capacity);
        if (capacity <= 0 || capacity > 1000) invalid();
        let data;
        if (v.level === '0') data = count;
        else if (v.level === '1') data = 1;
        else if (v.level === '5' && count >= 3) data = count - 1;
        else if (v.level === '6' && count >= 4) data = count - 2;
        else if (v.level === '10' && count >= 4 && count % 2 === 0) data = count / 2;
        else invalid();
        const usable = data * capacity;
        return {usable, binary: usable * 1e12 / (2 ** 40), raw: count * capacity, reserved: (count - data) * capacity};
    }

    function cronField(text, min, max) {
        const source = text.trim();
        if (source.length > 64) invalid();
        for (const item of source.split(',')) {
            const match = /^(\*|\d{1,2}(?:-\d{1,2})?)(?:\/(\d{1,2}))?$/.exec(item);
            if (!match) invalid();
            const [, range, step] = match;
            if (step) {
                if (range !== '*' && !range.includes('-')) invalid();
                integer(step, 1, max - min + 1);
            }
            if (range === '*') continue;
            const [first, last] = range.split('-').map(value => integer(value, min, max));
            if (last !== undefined && last < first) invalid();
        }
        return source;
    }

    function cron(v) {
        const fields = [
            [v.minute, 0, 59], [v.hour, 0, 23], [v.day, 1, 31], [v.month, 1, 12], [v.weekday, 0, 6],
        ];
        return {expression: fields.map(field => cronField(...field)).join(' ')};
    }

    function uuid(v) {
        const count = integer(v.count, 1, 50);
        if (!globalThis.crypto?.getRandomValues) invalid();
        const ids = Array.from({length: count}, () => {
            const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
            bytes[6] = (bytes[6] & 15) | 64;
            bytes[8] = (bytes[8] & 63) | 128;
            const hex = hexBytes(bytes);
            return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
        });
        return {ids: ids.join('\n'), count};
    }

    function hexBytes(bytes) {
        return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    }

    // RFC 1321, retained for legacy checksum comparison only.
    function md5(bytes) {
        const size = Math.ceil((bytes.length + 9) / 64) * 64;
        const buffer = new Uint8Array(size);
        buffer.set(bytes);
        buffer[bytes.length] = 128;
        const data = new DataView(buffer.buffer);
        data.setUint32(size - 8, bytes.length * 8, true);
        const state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
        const shifts = [[7, 12, 17, 22], [5, 9, 14, 20], [4, 11, 16, 23], [6, 10, 15, 21]];
        const constants = Array.from({length: 64}, (_, index) => Math.floor(2 ** 32 * Math.abs(Math.sin(index + 1))));
        for (let offset = 0; offset < size; offset += 64) {
            let [a, b, c, d] = state;
            for (let index = 0; index < 64; index += 1) {
                const round = Math.floor(index / 16);
                const shift = shifts[round][index % 4];
                let value;
                let word;
                if (round === 0) {
                    value = (b & c) | (~b & d);
                    word = index;
                } else if (round === 1) {
                    value = (d & b) | (~d & c);
                    word = (5 * index + 1) % 16;
                } else if (round === 2) {
                    value = b ^ c ^ d;
                    word = (3 * index + 5) % 16;
                } else {
                    value = c ^ (b | ~d);
                    word = (7 * index) % 16;
                }
                const sum = (a + value + constants[index] + data.getUint32(offset + word * 4, true)) | 0;
                [a, b, c, d] = [d, (b + (sum << shift | sum >>> (32 - shift))) | 0, b, c];
            }
            [a, b, c, d].forEach((word, index) => { state[index] = (state[index] + word) | 0; });
        }
        const output = new DataView(new ArrayBuffer(16));
        state.forEach((word, index) => output.setUint32(index * 4, word, true));
        return hexBytes(new Uint8Array(output.buffer));
    }

    async function hash(v) {
        if (v.input.length > 20000) invalid();
        const bytes = new TextEncoder().encode(v.input);
        if (v.algorithm === 'MD5') return {digest: md5(bytes), bytes: bytes.length};
        if (!['SHA-256', 'SHA-384', 'SHA-512'].includes(v.algorithm) || !globalThis.crypto?.subtle) invalid();
        const digest = await globalThis.crypto.subtle.digest(v.algorithm, bytes);
        return {digest: hexBytes(new Uint8Array(digest)), bytes: bytes.length};
    }

    function urlCodec(v) {
        if (v.input.length > 20000) invalid();
        try {
            if (v.op === 'componentEncode') return {output: encodeURIComponent(v.input)};
            if (v.op === 'componentDecode') return {output: decodeURIComponent(v.input)};
            if (v.op === 'uriEncode') return {output: encodeURI(v.input)};
            if (v.op === 'uriDecode') return {output: decodeURI(v.input)};
        } catch {
            invalid();
        }
        return invalid();
    }

    function formatJson(v) {
        const input = v.input;
        if (input.length > 20000) invalid();
        try {
            JSON.parse(input);
        } catch {
            invalid();
        }
        const tokens = input.match(/"(?:[^"\\]|\\[\s\S])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g);
        if (v.mode === 'compact') return {output: tokens.join('')};
        const indent = ' '.repeat(integer(v.spaces, 2, 4));
        let depth = 0;
        let output = '';
        const newline = () => '\n' + indent.repeat(depth);
        tokens.forEach((token, index) => {
            const previous = tokens[index - 1];
            const next = tokens[index + 1];
            if (token === '{' || token === '[') {
                output += token;
                depth += 1;
                if (depth > 100) invalid();
                if (next !== '}' && next !== ']') output += newline();
            } else if (token === '}' || token === ']') {
                depth -= 1;
                if (previous !== '{' && previous !== '[') output += newline();
                output += token;
            } else if (token === ',') output += ',' + newline();
            else if (token === ':') output += ': ';
            else output += token;
        });
        return {output};
    }

    function regex(v, _locale, {signal, workerUrl} = {}) {
        if (v.pattern.length > 300 || v.input.length > 12000 || !/^[gimsuy]*$/.test(v.flags) ||
            new Set(v.flags).size !== v.flags.length || !workerUrl) invalid();
        return new Promise((resolve, reject) => {
            if (signal?.aborted) {
                reject(new DOMException('Aborted', 'AbortError'));
                return;
            }
            const worker = new Worker(workerUrl);
            function finish(callback, value) {
                clearTimeout(timer);
                signal?.removeEventListener('abort', abort);
                worker.terminate();
                callback(value);
            }
            const abort = () => finish(reject, new DOMException('Aborted', 'AbortError'));
            let timer = setTimeout(() => finish(reject, new RangeError()), 5000);
            signal?.addEventListener('abort', abort, {once: true});
            worker.onmessage = ({data}) => {
                if (data.ready) {
                    clearTimeout(timer);
                    timer = setTimeout(() => finish(reject, new RangeError()), 1000);
                    worker.postMessage(v);
                } else if (data.error) finish(reject, new RangeError());
                else finish(resolve, {count: data.count, matches: data.count ? data.matches.join('\n') : undefined});
            };
            worker.onerror = () => finish(reject, new RangeError());
        });
    }

    function rendered(value) {
        if (!Number.isFinite(value)) invalid();
        return String(Number(value.toPrecision(13)));
    }

    function matrix(text) {
        const rows = text.trim().split(/[;\r\n]+/).map(row => row.trim().split(/[ ,\t]+/).map(token => {
            if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(token)) invalid();
            const value = number(token);
            if (Math.abs(value) > 1e12 || (value && Math.abs(value) < 1e-12)) invalid();
            return value;
        }));
        if (rows.length > 6 || rows[0].length > 6 || rows.some(row => row.length !== rows[0].length)) invalid();
        return rows;
    }

    function identity(size) {
        return Array.from({length: size}, (_, row) => Array.from({length: size}, (_, col) => Number(row === col)));
    }

    function eliminate(input, inverse) {
        const size = input.length;
        if (input[0].length !== size) invalid();
        const unit = identity(size);
        const work = input.map((row, index) => inverse ? [...row, ...unit[index]] : [...row]);
        const scales = input.map(row => Math.max(...row.map(Math.abs)));
        let determinant = 1;
        for (let col = 0; col < size; col += 1) {
            let pivot = col;
            for (let row = col + 1; row < size; row += 1) {
                const ratio = scales[row] ? Math.abs(work[row][col]) / scales[row] : 0;
                const best = scales[pivot] ? Math.abs(work[pivot][col]) / scales[pivot] : 0;
                if (ratio > best) pivot = row;
            }
            const value = work[pivot][col];
            if (value === 0 || (inverse && Math.abs(value) <= scales[pivot] * Number.EPSILON * size)) {
                if (inverse) invalid();
                return 0;
            }
            if (pivot !== col) {
                [work[pivot], work[col]] = [work[col], work[pivot]];
                [scales[pivot], scales[col]] = [scales[col], scales[pivot]];
                determinant *= -1;
            }
            determinant *= value;
            if (inverse) work[col] = work[col].map(item => item / value);
            for (let row = inverse ? 0 : col + 1; row < size; row += 1) {
                if (row === col) continue;
                const factor = inverse ? work[row][col] : work[row][col] / value;
                for (let item = col + 1; item < work[row].length; item += 1) {
                    work[row][item] -= factor * work[col][item];
                }
                work[row][col] = 0;
            }
        }
        return inverse ? work.map(row => row.slice(size)) : determinant;
    }

    function matrixOperation(v) {
        const a = matrix(v.a);
        let result;
        if (v.op === 'inverse') {
            result = eliminate(a, true);
        } else if (v.op === 'transpose') {
            result = a[0].map((_, column) => a.map(row => row[column]));
        } else {
            const b = matrix(v.b);
            if (v.op === 'multiply') {
                if (a[0].length !== b.length) invalid();
                result = a.map(row => b[0].map((_, col) => row.reduce((sum, value, i) => sum + value * b[i][col], 0)));
            } else {
                if (a.length !== b.length || a[0].length !== b[0].length || !['add', 'subtract'].includes(v.op)) invalid();
                const sign = v.op === 'add' ? 1 : -1;
                result = a.map((row, i) => row.map((value, col) => value + sign * b[i][col]));
            }
        }
        return {result: result.map(row => row.map(rendered).join('  ')).join('\n'), size: result.length + ' × ' + result[0].length};
    }

    function decimalParts(input) {
        const source = input.trim();
        const parts = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d{1,4}))?$/i.exec(source);
        if (!parts || source.length > 120) invalid();
        const [, sign, before = '', frac, leadingFrac, exp = '0'] = parts;
        const after = frac ?? leadingFrac ?? '';
        const coefficient = (before + after).replace(/^0+/, '');
        if (!coefficient) return {coefficient: '0', exponent: 0, negative: false};
        return {coefficient, exponent: Number(exp) - after.length + coefficient.length - 1, negative: sign === '-'};
    }

    function exponentForm(digits, exponent, negative) {
        const fraction = digits.slice(1);
        return (negative ? '-' : '') + digits[0] + (fraction ? '.' + fraction : '') +
            ' × 10^' + exponent;
    }

    function decimalForm(digits, exponent, negative) {
        if (Math.abs(exponent) > 200) return undefined;
        const point = exponent + 1;
        const sign = negative ? '-' : '';
        if (point <= 0) return sign + '0.' + '0'.repeat(-point) + digits;
        if (point >= digits.length) return sign + digits + '0'.repeat(point - digits.length);
        return sign + digits.slice(0, point) + '.' + digits.slice(point);
    }

    function rounding(v) {
        const {coefficient, exponent, negative} = decimalParts(v.value);
        const count = integer(v.count, 1, 30);
        let digits = coefficient.slice(0, count).padEnd(count, '0');
        let power = exponent;
        if (coefficient.length > count && coefficient[count] >= '5') {
            digits = (BigInt(digits) + 1n).toString();
            if (digits.length > count) {
                power += 1;
                digits = digits.slice(0, count);
            }
        }
        return {scientific: exponentForm(digits, power, negative), decimal: decimalForm(digits, power, negative)};
    }

    function power(v) {
        const base = v.base.trim();
        const exponent = number(v.exponent);
        if (exponent >= 0 && Number.isInteger(exponent) && exponent <= 1000 && /^[+-]?\d{1,40}$/.test(base)) {
            if (exponent === 0 && BigInt(base) === 0n) invalid();
            const result = (BigInt(base) ** BigInt(exponent)).toString();
            if (result.length > 6000) invalid();
            return {result};
        }
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(base)) invalid();
        const value = number(base);
        if (value === 0 && exponent <= 0) invalid();
        return {result: rendered(value ** exponent)};
    }

    function factorial(v) {
        const count = integer(v.n, 0, 1000);
        let product = 1n;
        for (let index = 2n; index <= BigInt(count); index += 1n) product *= index;
        const result = product.toString();
        return {result, digits: result.length};
    }

    function fibonacci(v) {
        const n = integer(v.n, 0, 5000);
        let a = 0n;
        let b = 1n;
        for (let i = 0; i < n; i += 1) [a, b] = [b, a + b];
        const result = a.toString();
        return {result, digits: result.length};
    }

    function arithmetic(v) {
        const initial = number(v.a);
        const step = number(v.d);
        const count = integer(v.n, 1, 100000);
        const last = initial + (count - 1) * step;
        return {term: rendered(last), sum: rendered(count * (initial + last) / 2)};
    }

    function geometric(v) {
        const initial = number(v.a);
        const ratio = number(v.r);
        const count = integer(v.n, 1, 10000);
        if (!initial) return {term: '0', sum: '0'};
        const last = initial * ratio ** (count - 1);
        const total = ratio === 1 ? initial * count :
            initial * (ratio > 0 ? Math.expm1(count * Math.log(ratio)) : ratio ** count - 1) / (ratio - 1);
        return {term: rendered(last), sum: rendered(total)};
    }

    function modulo(v) {
        const a = parseInteger(v.a, 10);
        const b = parseInteger(v.b, 10);
        if (!b) invalid();
        const positive = b < 0n ? -b : b;
        const signed = a % b;
        const mod = signed < 0n ? signed + positive : signed;
        return {modulo: mod.toString(), remainder: signed.toString(), quotient: ((a - mod) / b).toString()};
    }

    Object.assign(globalThis.AgeCalc100 ||= {}, {
        311: baseConversion, 312: bitwise, 313: subnet, 314: raid, 315: cron, 316: uuid, 317: hash, 318: urlCodec,
        319: formatJson, 320: regex, 321: factorial, 322: power, 323: matrixOperation,
        324: v => ({determinant: rendered(eliminate(matrix(v.a), false))}),
        325: arithmetic, 326: geometric, 327: fibonacci,
        328: v => {
            const {coefficient, exponent, negative} = decimalParts(v.value);
            return {scientific: exponentForm(coefficient, exponent, negative), decimal: decimalForm(coefficient, exponent, negative)};
        },
        329: rounding, 330: modulo,
    });
})();
