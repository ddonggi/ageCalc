const test = require('node:test');
const assert = require('node:assert/strict');
const { lunchCandidates, drawCandidates, nicknameCandidates } = require('../static/js/photo-lifestyle');

test('filters the selected meal group using localized comma separators', () => {
    assert.deepEqual(lunchCandidates([['Mushroom rice', 'Chicken rice'], ['Udon']], 1, 'mushroom，udon'), ['Chicken rice']);
    assert.deepEqual(lunchCandidates([['닭국수'], ['쌀국수']], 0, '국수'), []);
});

test('offers distinct candidates and combines different words', () => {
    assert.deepEqual(nicknameCandidates(['Dawn', 'Mist'], true), ['DawnMist', 'MistDawn']);
    assert.deepEqual(drawCandidates(['a', 'b', 'c'], 3, () => 0), ['a', 'b', 'c']);
});
