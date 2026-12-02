'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
require('../static/js/calculator-500-textweb5.js');
const metadata = require('../content/calculator_catalog_textweb5.json');

const run = (id, input, locale = 'en') => globalThis.AgeCalc100[id](input, locale);
const near = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-9, `${value} != ${expected}`);
const locales = ['ko', 'en', 'ja', 'es', 'pt-BR', 'zh-CN'];

test('all 30 catalog entries provide localized text and working defaults', () => {
    assert.deepEqual(metadata.map(item => item.id), Array.from({length: 30}, (_, i) => i + 401));
    for (const item of metadata) {
        for (const localized of [item.title, item.note, ...item.fields.map(f => f.label),
            ...item.fields.flatMap(f => (f.options || []).map(option => option.label)),
            ...item.results.map(result => result.label), ...item.sources.map(source => source.label)]) {
            assert.deepEqual(Object.keys(localized), locales);
            assert.ok(Object.values(localized).every(value => value.trim()));
        }
        assert.ok(item.aliases.length >= 2);
        for (const locale of locales) {
            const input = Object.fromEntries(item.fields.map(field => [
                field.id, String(typeof field.value === 'object' ? field.value[locale] : field.value),
            ]));
            const result = run(item.id, input, locale);
            for (const output of item.results) {
                assert.notEqual(result[output.id], undefined, `${item.id} ${locale} ${output.id}`);
                if (typeof result[output.id] === 'number') assert.ok(Number.isFinite(result[output.id]));
            }
        }
    }
});

test('401 counts visible graphemes and removes whitespace from the second total', () => {
    assert.deepEqual(run(401, {input: 'e\u0301 👩🏽‍🌾\r\n한'}), {characters: 5, nonspace: 3});
    assert.deepEqual(run(401, {input: ''}), {characters: 0, nonspace: 0});
});

test('402 finds Unicode words rather than counting separators', () => {
    assert.equal(run(402, {input: 'One, two\nthree! 😊'}).words, 3);
    assert.equal(run(402, {input: '你好世界'}, 'zh-CN').words, 2);
});

test('403 estimates by user-selected bytes per token and rounds upward', () => {
    assert.deepEqual(run(403, {input: 'é!', rate: 2}), {tokens: 2, bytes: 3});
    assert.throws(() => run(403, {input: 'a', rate: 0}), RangeError);
});

test('404 divides segmented word count by reading speed', () => {
    assert.deepEqual(run(404, {input: 'One two three four', speed: 120}), {words: 4, minutes: 4 / 120});
    assert.throws(() => run(404, {input: 'word', speed: ''}), RangeError);
});

test('405 keeps first occurrences and retains their content', () => {
    assert.deepEqual(run(405, {input: 'a\r\n b\na\n b\nA'}), {output: 'a\n b\nA', removed: 2});
});

test('406 converts case with Unicode locale-aware mappings', () => {
    assert.deepEqual(run(406, {input: 'Straße\nÁrbol'}), {upper: 'STRASSE\nÁRBOL', lower: 'straße\nárbol'});
});

test('407 can join lines with a space or directly', () => {
    const input = 'one\r\ntwo\rthree\u2028four';
    assert.equal(run(407, {input, join: 'space'}).output, 'one two three four');
    assert.equal(run(407, {input, join: 'none'}).output, 'onetwothreefour');
});

test('408 sorts lines naturally in either direction', () => {
    const input = 'Item 10\nItem 2\nItem 1';
    assert.equal(run(408, {input, order: 'asc'}).output, 'Item 1\nItem 2\nItem 10');
    assert.equal(run(408, {input, order: 'desc'}).output, 'Item 10\nItem 2\nItem 1');
});

test('409 distinguishes insertions, removals and unchanged lines', () => {
    const actual = run(409, {before: 'a\nb\nc', after: 'a\nx\nc\ny'});
    assert.deepEqual(actual, {added: 2, removed: 1, diff: '  a\n- b\n+ x\n  c\n+ y'});
    assert.equal(run(409, {before: '', after: 'a'}).diff, '+ a');
    assert.equal(run(409, {before: '', after: ''}).diff, '');
});

test('410 separates UTF-8 bytes from UTF-16 code units', () => {
    assert.deepEqual(run(410, {input: '한😄a'}), {utf8: 8, utf16: 8, points: 3});
});

test('411 and 412 preview at their selected grapheme limit', () => {
    assert.deepEqual(run(411, {input: 'A 👩‍🎨 B', limit: 3}), {preview: 'A 👩‍🎨…', length: 5});
    assert.deepEqual(run(412, {input: 'A\nB', limit: 4}), {preview: 'A B', length: 3});
});

test('413 counts whole word phrases in normalized case', () => {
    const result = run(413, {input: 'Red apple, RED APPLE and pineapple.', keyword: 'red apple'});
    assert.equal(result.matches, 2);
    assert.equal(result.words, 6);
    near(result.density, 100 / 3);
    assert.throws(() => run(413, {input: 'abc', keyword: '!!!'}), RangeError);
});

test('414 preserves other URL components, and encodes and replaces campaign values', () => {
    const input = {url: 'https://example.com/go?x=1&utm_source=old#top', source: 'a&b', medium: 'email', campaign: 'new page', term: '', content: ''};
    const url = new URL(run(414, input).output);
    assert.equal(url.hash, '#top');
    assert.equal(url.searchParams.get('x'), '1');
    assert.deepEqual(url.searchParams.getAll('utm_source'), ['a&b']);
    assert.equal(url.searchParams.get('utm_campaign'), 'new page');
    assert.throws(() => run(414, {...input, url: 'javascript:void(0)'}), RangeError);
});

test('415 emits one robots group with optional sitemap and rejects malformed path rules', () => {
    const input = {agent: '*', disallow: '/one/\n/two/*', allow: '/two/public', sitemap: 'https://example.com/sitemap.xml'};
    assert.equal(run(415, input).output, 'User-agent: *\nDisallow: /one/\nDisallow: /two/*\nAllow: /two/public\nSitemap: https://example.com/sitemap.xml');
    assert.throws(() => run(415, {...input, allow: '/foo#comment'}), RangeError);
});

test('416 deduplicates same-origin URLs, escapes XML and rejects fragments or mixed origins', () => {
    const first = 'https://example.com/?a=1&b=2';
    const result = run(416, {input: first + '\n' + first + '\nhttps://example.com/second'});
    assert.equal(result.count, 2);
    assert.ok(result.output.includes('?a=1&amp;b=2'));
    assert.throws(() => run(416, {input: first + '\nhttps://other.example/'}), RangeError);
    assert.throws(() => run(416, {input: first + '#fragment'}), RangeError);
});

test('417 generates escaped links for unique canonical language tags and x-default', () => {
    const input = 'en-us https://example.com/en?a=1&b=2\nx-default https://example.com/';
    const result = run(417, {input});
    assert.equal(result.count, 2);
    assert.ok(result.output.includes('hreflang="en-US" href="https://example.com/en?a=1&amp;b=2"'));
    assert.throws(() => run(417, {input: input + '\nEN-us https://example.com/another'}), RangeError);
});

test('418 keeps JSON-LD parseable even when user text contains a script closing tag', () => {
    const output = run(418, {type: 'WebPage', url: 'https://example.com/', name: 'Example', description: '</script> & page'}).output;
    assert.ok(!output.includes('<'));
    assert.equal(JSON.parse(output).description, '</script> & page');
    assert.equal(JSON.parse(output)['@context'], 'https://schema.org');
});

test('419 keeps Unicode letters and gives a URL-encoded alternative', () => {
    assert.deepEqual(run(419, {input: ' Ａ 뜨거운 Café / Tea! '}), {
        slug: 'a-뜨거운-café-tea', encoded: 'a-' + encodeURIComponent('뜨거운-café') + '-tea',
    });
    assert.throws(() => run(419, {input: '!!!'}), RangeError);
});

test('420 calculates clicks and estimated conversions from entered assumptions', () => {
    assert.deepEqual(run(420, {volume: 20000, ctr: 3, conversion: 2}), {clicks: 600, conversions: 12});
    assert.throws(() => run(420, {volume: 5, ctr: 100.01, conversion: 5}), RangeError);
});

test('421 uses independent trials and preserves tiny nonzero probabilities', () => {
    const result = run(421, {rate: 10, attempts: 2});
    near(result.success, 19);
    near(result.failure, 81);
    near(result.expected, 0.2);
    assert.ok(run(421, {rate: 1e-15, attempts: 100}).success > 0);
    assert.equal(run(421, {rate: 100, attempts: 0}).success, 0);
    assert.equal(run(421, {rate: '-0', attempts: 3}).success, 0);
});

test('422 multiplies stage probabilities and reports the first failure risk', () => {
    const result = run(422, {rates: '80\n50\n25'});
    near(result.success, 10);
    near(result.failure, 90);
    assert.deepEqual(run(422, {rates: '100\n100'}), {success: 100, failure: 0});
    assert.throws(() => run(422, {rates: '80\n101'}), RangeError);
    assert.ok(Math.abs(run(422, {rates: '12,5; 50'}, 'pt-BR').success - 6.25) < 1e-10);
    assert.throws(() => run(422, {rates: '80,50,25'}), RangeError);
});

test('423 sums linear XP requirements and deducts progress within the current level', () => {
    assert.deepEqual(run(423, {level: 10, target: 13, base: 100, growth: 25, progress: 50}), {levels: 3, needed: 325});
    assert.throws(() => run(423, {level: 10, target: 11, base: 100, growth: 25, progress: 101}), RangeError);
});

test('424 includes reload time in sustained DPS', () => {
    assert.deepEqual(run(424, {damage: 50, speed: 5, magazine: 10, reload: 3}), {burst: 250, sustained: 100, cycle: 5});
});

test('425 weights normal and critical hits by chance', () => {
    assert.deepEqual(run(425, {damage: 100, rate: 25, multiplier: 2}), {expected: 125, critical: 200});
});

test('426 deducts owned currency and expresses the remainder in hours', () => {
    assert.deepEqual(run(426, {have: 1000, target: 4000, rate: 600}), {remaining: 3000, hours: 5});
    assert.deepEqual(run(426, {have: 4000, target: 1000, rate: 600}), {remaining: 0, hours: 0});
});

test('427 estimates attempts for confidence and handles impossible thresholds', () => {
    const result = run(427, {rate: 10, attempts: 10, target: 50});
    near(result.success, 100 * (1 - 0.9 ** 10));
    assert.equal(result.required, 7);
    assert.equal(run(427, {rate: 50, attempts: 1, target: 75}).required, 2);
    assert.equal(run(427, {rate: 0, attempts: 10, target: 50}).required, undefined);
});

test('428 computes current win rate and whole consecutive wins to the target', () => {
    assert.deepEqual(run(428, {wins: 3, losses: 2, target: 75}), {rate: 60, required: 3});
    assert.deepEqual(run(428, {wins: 0, losses: 0, target: 70}), {rate: undefined, required: 1});
    assert.deepEqual(run(428, {wins: 3, losses: 2, target: 100}), {rate: 60, required: undefined});
    assert.equal(run(428, {wins: 321, losses: 179, target: 64.2}).required, 0);
});

test('429 uses the one-death denominator convention for a clean game', () => {
    assert.deepEqual(run(429, {kills: 9, deaths: 0, assists: 3}), {kda: 12, kd: 9});
    assert.equal(run(429, {kills: 9, deaths: 3, assists: 3}).kda, 4);
});

test('430 computes expected score and a zero-sum Elo update for one match', () => {
    const result = run(430, {rating: 1500, opponent: 1500, k: 32, score: '1'});
    assert.deepEqual(result, {expected: 50, change: 16, rating: 1516, opponent: 1484});
    assert.equal(run(430, {rating: 1500, opponent: 1500, k: 32, score: '0.5'}).change, 0);
});
