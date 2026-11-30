const test = require('node:test');
const assert = require('node:assert/strict');
const { anniversaryPlan } = require('../static/js/annual-anniversaries.js');
const { buildEvent } = require('../static/js/anniversary-calendar.js');

test('wedding milestone schedule includes the next exact anniversary only once', () => {
    const events = anniversaryPlan({wedding: '2017-05-20'}, '2027-05-20');
    const next = events.filter(e => e.days >= 0)[0];
    assert.deepEqual(next, {kind:'wedding-anniversary', years:10, date:'2027-05-20', weekday:'목', days:0});
    assert.equal(events.filter(e => e.years === 10).length, 1);
    assert.equal(anniversaryPlan({wedding:'2017-05-20'},'2027-05-21').find(e => e.days >= 0).years, 11);
});

test('February 29 anniversaries roll to March 1 but return to Feb 29', () => {
    const birth = '2024-02-29';
    assert.equal(anniversaryPlan({birth},'2025-02-28')[0].date, '2025-03-01');
    assert.equal(anniversaryPlan({birth},'2028-02-28')[0].date, '2028-02-29');
});

test('adoption alone, both dates together, same day and different years', () => {
    const b = {birth:'2020-03-15', adoption:'2022-03-15'};
    assert.deepEqual(anniversaryPlan(b,'2026-03-15').map(e => [e.years,e.days]), [[6,0],[4,0]]);
    assert.equal(anniversaryPlan({adoption:'2026-03-15'},'2026-03-15')[0].date, '2027-03-15');
    assert.equal(anniversaryPlan({...b, adoption:'2022-04-15'},'2026-03-16')[0].kind, 'pet-adoption');
});

test('invalid calendar dates, future or inconsistent input and upper boundary', () => {
    for (const values of [{}, {wedding:'2026-02-29'}, {birth:'2027-01-01'}, {birth:'2023-02-03', adoption:'2020-01-01'}]) {
        assert.throws(() => anniversaryPlan(values,'2026-12-01'));
    }
    assert.deepEqual(anniversaryPlan({birth:'9999-01-01'},'9999-12-30'), []);
});

test('anniversary events export as an all-day ICS with the correct label', () => {
    const uid='123e4567-e89b-42d3-a456-426614174000';
    for (const [kind,label] of [['wedding-anniversary','결혼기념일'],['pet-birthday','반려동물 생일'],['pet-adoption','반려동물 입양기념일']]) {
        const file=buildEvent({kind,uid,dtstamp:'20261130T000000Z',date:'20280229'});
        assert.ok(file.includes('DTEND;VALUE=DATE:20280301\r\n'));
        assert.ok(file.includes('SUMMARY:'+label+'\r\n'));
    }
});
