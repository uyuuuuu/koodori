import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { exhibitions } from '../demo/src/data/exhibitions.ts';
import { addMonths, daysIn, period, shortDate, weekdayName } from '../demo/src/lib/dates.ts';
import { endsSoon, findExhibitions, isOpen, inMonth, readFilters, writeFilters } from '../demo/src/lib/filters.ts';
import { closeUps } from '../demo/src/data/close-ups.ts';
import { courses } from '../demo/src/data/courses.ts';
import { reviews } from '../demo/src/data/reviews.ts';
import { hoursOn, venues } from '../demo/src/data/venues.ts';
import { AVERAGE, PASS, passSaving } from '../demo/src/lib/pass.ts';
import { average, pageOf, reviewProblems, spread } from '../demo/src/lib/reviews.ts';
import { newDraft, problems, total } from '../demo/src/lib/reservation.ts';

const read = query => readFilters(new URLSearchParams(query));
const ids = query => findExhibitions(read(query)).map(item => item.id);
const find = id => exhibitions.find(item => item.id === id);

test('dates are written with the right weekday', () => {
  assert.equal(weekdayName('2027-01-09'), '土');
  assert.equal(period('2026-12-18', '2027-01-10'), '12/18（金）〜1/10（日）');
  assert.equal(period('2027-01-10', '2027-01-10'), '1/10（日）');
  assert.equal(shortDate('2027-02-07'), '2/7（日）');
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(daysIn('2027-02').length, 28);
});

test('every exhibition has valid dates and a picture', async () => {
  for (const item of exhibitions) {
    assert.ok(item.start <= item.end, item.id);
    await access(new URL(`../demo/public/images/art/${item.art}.jpg`, import.meta.url));
  }
});

test('filters combine, and the search looks only at titles, venues and works', () => {
  assert.equal(ids('').length, exhibitions.length);
  assert.deepEqual(ids('free=1&kind=landscape'), ['harvest', 'toledo']);
  assert.ok(ids('period=soon').every(id => find(id).start > '2027-01-09'));
  assert.ok(ids('q=ゴッホ').includes('yellow'));
  assert.deepEqual(ids('q=保存'), []);
  assert.deepEqual(ids('q=ゴッホ 黄色'), ['yellow']);
  assert.equal(ids('sort=cheap').map(id => find(id).price)[0], 0);
  assert.deepEqual(exhibitions.filter(endsSoon).map(item => item.id).sort(), ['flowers', 'portrait']);
  assert.ok(!exhibitions.filter(inMonth('2026-12')).some(item => item.id === 'fields'));
});

test('the URL keeps only what differs from the defaults and ignores bad values', () => {
  assert.equal(writeFilters(read('')).toString(), '');
  const query = 'period=now&kind=landscape%2Cstill&free=1&area=east&q=%E9%A2%A8&sort=cheap&view=schedule&month=2027-02&show=fields';
  assert.equal(writeFilters(read(query)).toString(), query);
  assert.equal(writeFilters(read('period=toString&kind=x&area=moon&month=2031-01&show=nothing&sort=')).toString(), '');
});

test('a reservation adds up and reports what is wrong', () => {
  const item = find('fields'), draft = newDraft(item);
  assert.equal(draft.date, '2027-01-09');
  assert.equal(newDraft(find('yellow')).date, '2027-01-15');
  assert.equal(total(item, { ...draft, count: 2, audio: true }), 2200);
  assert.deepEqual(Object.keys(problems(item, draft)), ['email']);
  assert.deepEqual(problems(item, { ...draft, email: 'a@example.com' }), {});
  assert.deepEqual(Object.keys(problems(item, { ...draft, email: 'a@b', date: '2027-03-01' })), ['date', 'email']);
});

test('venues, routes, close-ups and reviews agree with the exhibitions', () => {
  assert.deepEqual(venues.map(venue => venue.name).sort(), exhibitions.map(item => item.venue).sort());
  assert.equal(hoursOn(venues[0], 1), null);
  assert.equal(hoursOn(venues[0], 5), '10:00〜20:00');
  const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  for (const { name, stops } of Object.values(courses)) stops.forEach((stop, i) => {
    const item = find(stop.id), venue = venues.find(place => place.name === item.venue), leave = minutes(stop.arrive) + stop.stay;
    assert.ok(isOpen(item), `${name} ${stop.id}`);
    // The demo stays on a Saturday.
    assert.ok(minutes(venue.opens) <= minutes(stop.arrive) && leave <= minutes(venue.closes) && !venue.closed.includes(6), `${name} ${stop.id}`);
    if (stops[i + 1]) assert.ok(leave + stop.walk <= minutes(stops[i + 1].arrive), `${name} ${stop.id}`);
  });
  for (const cut of closeUps) { const item = find(cut.id); assert.ok(cut.x + cut.size <= 1 && cut.y + cut.size * item.width / item.height <= 1, cut.id); }
  for (const review of reviews) assert.ok(find(review.exhibition).start <= review.date, review.id);
});

test('reviews are counted, paged and checked', () => {
  assert.equal(spread(reviews).reduce((sum, { count }) => sum + count, 0), reviews.length);
  assert.ok(average(reviews) >= 1 && average(reviews) <= 5);
  assert.deepEqual(pageOf(reviews, 3).map(({ id }) => id), ['r7', 'r8', 'r9']);
  assert.deepEqual(Object.keys(reviewProblems({ stars: 0, text: ' ' })), ['stars', 'text']);
  assert.deepEqual(reviewProblems({ stars: 3, text: 'あ'.repeat(120) }), {});
  assert.ok(reviewProblems({ stars: 3, text: 'あ'.repeat(121) }).text);
  assert.equal(passSaving(1), AVERAGE - PASS);
});
