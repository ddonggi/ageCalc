'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {createHash} = require('node:crypto');
const metadata = require('../content/calculator_catalog_itmath4.json');
require('../static/js/calculator-400-itmath4.js');

const calculate = (id, values, options) => globalThis.AgeCalc100[id](values, 'en', options);

test('all localized examples produce a documented value', async () => {
    const languages = ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN'];
    assert.deepEqual(metadata.map(item => item.id), Array.from({length: 20}, (_, index) => index + 311));
    for (const item of metadata) {
        for (const lang of languages) {
            assert.ok(item.title[lang] && item.note[lang]);
            for (const field of item.fields) {
                assert.ok(field.label[lang], `${item.id} ${field.id} ${lang}`);
                for (const option of field.options ?? []) assert.ok(option.label[lang]);
            }
            for (const result of item.results) assert.ok(result.label[lang]);
            for (const source of item.sources) assert.ok(source.label[lang]);
            if (item.id === 320) continue; // Exercised below using the actual worker protocol.
            const values = Object.fromEntries(item.fields.map(field => [field.id, String(field.value)]));
            const answer = await globalThis.AgeCalc100[item.id](values, lang);
            assert.ok(item.results.some(result => answer[result.id] != null), `${item.id} ${lang}`);
        }
    }
});

test('base conversion and bitwise operations keep widths and large integers exact', () => {
    assert.equal(calculate(311, {value: 'ffffffffffffffff', radix: '16', target: '10'}).converted, '18446744073709551615');
    assert.equal(calculate(311, {value: '-a', radix: '16', target: '2'}).converted, '-1010');
    assert.throws(() => calculate(311, {value: '12', radix: '2', target: '10'}), RangeError);
    const options = {a: '255', b: '15', width: '8', radix: '10', shift: '1'};
    assert.deepEqual(calculate(312, {...options, op: 'xor'}), {binary: '11110000', hex: 'F0', unsigned: '240', signed: '-16'});
    assert.equal(calculate(312, {...options, op: 'right'}).unsigned, '127');
    assert.equal(calculate(312, {...options, op: 'left'}).signed, '-2');
    assert.equal(calculate(312, {...options, op: 'not'}).unsigned, '0');
});

test('CIDR and RAID cover prefix and capacity boundaries', () => {
    assert.equal(calculate(313, {cidr: '192.0.2.130/26'}).broadcast, '192.0.2.191');
    const p2p = calculate(313, {cidr: '192.0.2.130/31'});
    assert.equal(p2p.usable, '192.0.2.130 – 192.0.2.131');
    assert.equal(p2p.broadcast, undefined);
    assert.equal(calculate(313, {cidr: '192.0.2.130/32'}).hosts, '1');
    assert.equal(calculate(313, {cidr: '128.0.0.0/0'}).total, '4294967296');
    assert.equal(calculate(313, {cidr: '2001:db8::abc/64'}).last, '2001:db8::ffff:ffff:ffff:ffff');
    assert.equal(calculate(313, {cidr: '::ffff:192.0.2.1/128'}).network, '::ffff:c000:201/128');
    assert.equal(calculate(313, {cidr: '::/0'}).total, (2n ** 128n).toString());
    for (const cidr of ['01.0.0.0/16', '192.0.2.256/24', ':::/64', '2001:db8::1::/64', '::/129']) {
        assert.throws(() => calculate(313, {cidr}), RangeError);
    }
    assert.equal(calculate(314, {count: '4', capacity: '8', level: '6'}).usable, 16);
    assert.equal(calculate(314, {count: '8', capacity: '8', level: '10'}).reserved, 32);
    assert.throws(() => calculate(314, {count: '3', capacity: '5', level: '6'}), RangeError);
});

test('cron expression and UUID are composed without executing external operations', () => {
    const input = {minute: '*/15', hour: '9-17', day: '*', month: '*', weekday: '1-5'};
    assert.equal(calculate(315, input).expression, '*/15 9-17 * * 1-5');
    for (const minute of ['60', '15-5', '*/0', '*;0', '5/3']) {
        assert.throws(() => calculate(315, {...input, minute}), RangeError);
    }
    const ids = calculate(316, {count: '12'}).ids.split('\n');
    assert.equal(new Set(ids).size, 12);
    assert.ok(ids.every(id => /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)));
});

test('hashes, percent encoding and JSON formatting handle text without lossy round trips', async () => {
    for (const input of ['', 'abc', '한글 😄', ...[55, 56, 63, 64, 65, 128].map(n => 'a'.repeat(n))]) {
        for (const algorithm of ['MD5', 'SHA-256', 'SHA-384', 'SHA-512']) {
            const value = await calculate(317, {input, algorithm});
            const digest = createHash(algorithm.toLowerCase().replace('-', '')).update(input).digest('hex');
            assert.deepEqual(value, {digest, bytes: Buffer.byteLength(input)});
        }
    }
    const encoded = calculate(318, {input: '한글+?', op: 'componentEncode'}).output;
    assert.equal(calculate(318, {input: encoded, op: 'componentDecode'}).output, '한글+?');
    assert.equal(calculate(318, {input: 'a+%20b', op: 'componentDecode'}).output, 'a+ b');
    assert.throws(() => calculate(318, {input: '%ZZ', op: 'uriDecode'}), RangeError);
    const input = '{"big":9007199254740993123,"x":1e1000,"rows":[{}, {"a":"\\\"[]"}],"dup":1,"dup":2}';
    assert.equal(calculate(319, {input, mode: 'compact'}).output, input.replace(', {', ',{'));
    assert.ok(calculate(319, {input, mode: 'pretty', spaces: '2'}).output.includes('"big": 9007199254740993123'));
    assert.throws(() => calculate(319, {input: '{"a":1,}', mode: 'compact'}), RangeError);
});

test('worker match counts respect flags and empty Unicode matches, and caller abort terminates', async () => {
    let response;
    const formerSelf = globalThis.self;
    const formerWorker = globalThis.Worker;
    globalThis.self = {postMessage: data => { response = data; }};
    require('../static/js/calculator-400-regex-worker.js');
    const runWorker = globalThis.self.onmessage;
    const execute = data => {
        runWorker({data});
        return response;
    };
    try {
        assert.deepEqual(response, {ready: true});
        assert.equal(execute({pattern: '[A-Za-z]+', input: 'Alpha 3 Beta', flags: 'g'}).count, 2);
        assert.equal(execute({pattern: '', input: '😄', flags: 'gu'}).count, 2);
        assert.equal(execute({pattern: '', input: '😄', flags: 'g'}).count, 3);
        assert.deepEqual(execute({pattern: 'x', input: 'aaaa', flags: 'g'}), {count: 0, matches: []});
        assert.equal(execute({pattern: 'x', input: 'x'.repeat(60), flags: 'g'}).matches.length, 50);
        assert.deepEqual(execute({pattern: '[', input: 'test', flags: ''}), {error: true});

        let terminated = 0;
        class ReadyWorker {
            constructor() { queueMicrotask(() => { if (!this.stopped) this.onmessage({data: {ready: true}}); }); }
            terminate() {
                this.stopped = true;
                terminated += 1;
            }
        }
        globalThis.Worker = class extends ReadyWorker {
            postMessage(data) { queueMicrotask(() => this.onmessage({data: execute(data)})); }
        };
        const found = await calculate(320, {pattern: '\\w+', input: 'abc 123', flags: 'g'}, {workerUrl: '/worker.js'});
        assert.equal(found.count, 2);
        assert.equal(terminated, 1);
        globalThis.Worker = class extends ReadyWorker {
            postMessage() {}
        };
        const controller = new AbortController();
        const pending = calculate(320, {pattern: 'a', input: 'abc', flags: 'g'}, {workerUrl: '/worker.js', signal: controller.signal});
        controller.abort();
        await assert.rejects(pending, {name: 'AbortError'});
        assert.equal(terminated, 2);
        await assert.rejects(calculate(320, {pattern: 'a', input: 'abc', flags: 'g'}, {workerUrl: '/worker.js'}), RangeError);
        assert.equal(terminated, 3);
    } finally {
        globalThis.Worker = formerWorker;
        globalThis.self = formerSelf;
    }
});

test('matrix operations, sequences and integer arithmetic have deterministic results', () => {
    assert.equal(calculate(321, {n: '0'}).result, '1');
    assert.equal(calculate(321, {n: '1000'}).digits, 2568);
    assert.equal(calculate(322, {base: '2', exponent: '100'}).result, '1267650600228229401496703205376');
    assert.throws(() => calculate(322, {base: '-2', exponent: '.5'}), RangeError);
    assert.deepEqual(calculate(323, {a: '1 2 3; 4 5 6', b: '7 8; 9 10; 11 12', op: 'multiply'}), {result: '58  64\n139  154', size: '2 × 2'});
    assert.equal(calculate(323, {a: '1 2; 3 4', op: 'inverse'}).result, '-2  1\n1.5  -0.5');
    assert.throws(() => calculate(323, {a: '1 2; 2 4', op: 'inverse'}), RangeError);
    assert.equal(calculate(324, {a: '0 2; 3 4'}).determinant, '-6');
    assert.deepEqual(calculate(325, {a: '5', d: '3', n: '10'}), {term: '32', sum: '185'});
    assert.deepEqual(calculate(326, {a: '2', r: '-3', n: '4'}), {term: '-54', sum: '-40'});
    assert.deepEqual(calculate(326, {a: '2', r: '1', n: '4'}), {term: '2', sum: '8'});
    assert.equal(calculate(327, {n: '100'}).result, '354224848179261915075');
    assert.deepEqual(calculate(328, {value: '.00001230'}), {scientific: '1.230 × 10^-5', decimal: '0.00001230'});
    assert.deepEqual(calculate(329, {value: '-9.995', count: '3'}), {scientific: '-1.00 × 10^1', decimal: '-10.0'});
    assert.deepEqual(calculate(330, {a: '-17', b: '-5'}), {modulo: '3', remainder: '-2', quotient: '4'});
    assert.throws(() => calculate(330, {a: '12', b: '0'}), RangeError);
});
