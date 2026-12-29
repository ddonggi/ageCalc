const test = require('node:test');
const assert = require('node:assert/strict');
const { birthYears } = require('../static/js/birth-year-lookup.js');

test('birthday today counts as reached; older year still awaits its birthday', () => {
    assert.deepEqual(birthYears('27', 2027), {annual: 2000, reached: 2000, upcoming: 1999});
    assert.deepEqual(birthYears('26', 2026), {annual: 2000, reached: 2000, upcoming: 1999});
});

test('a baby born this year or late last year can be zero', () => {
    assert.deepEqual(birthYears('0', 2027), {annual: 2027, reached: 2027, upcoming: 2026});
    assert.equal(birthYears('100', 2027).upcoming, 1926);
});

test('missing or non-canonical ages are never treated as zero', () => {
    for (const age of ['', '-1', '1e1', '01', '101', '1.5', '1 0']) {
        assert.equal(birthYears(age, 2027), null);
    }
});
