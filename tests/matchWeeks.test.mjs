import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suggestWeeks, weekIssue, matchDay } from '../src/app/matchWeeks.ts';

const fixture = (matchNumber, day, stage = 'League') => ({
  matchNumber, startsAt: '2027-' + day + 'T15:30:00+05:30', stage,
});
const matches = [
  fixture(1, '03-28'), fixture(2, '04-02'), fixture(3, '04-03'),
  fixture(4, '04-11'), fixture(5, '04-13', 'Qualifier 1'), fixture(6, '04-19', 'Final'),
];

test('Sunday opener, Saturday rollover, extended final league week and separate playoffs', () => {
  const weeks = suggestWeeks(matches, 6, 0);
  assert.deepEqual(weeks[0], { start: '2027-03-28', end: '2027-04-02', playoffs: false });
  assert.equal(weeks[1].start, '2027-04-03');
  assert.deepEqual(weeks.at(-1), { start: '2027-04-13', end: '2027-04-19', playoffs: true });
  const merged = [weeks[0], { ...weeks[1], end: weeks[2].end }, weeks[3]];
  assert.equal(weekIssue(merged, matches, 0), '');
  assert.match(weekIssue(merged.slice(0, 2), matches, 0), /playoff/);
  assert.equal(matchDay({ startsAt: '2027-04-02T19:00:00Z' }), '2027-04-03');
});

test('started fixtures keep their original week when the pattern changes', () => {
  const started = [{ ...matches[0], weekStart: '2027-03-22' }, ...matches.slice(1)];
  const now = Date.parse('2027-03-29T00:00:00Z');
  const weeks = suggestWeeks(started, 6, now);
  assert.equal(weeks[0].start, '2027-03-22');
  assert.equal(weekIssue(weeks, started, now), '');
  assert.match(weekIssue(suggestWeeks(started, 6, 0), started, now), /has started/);
});
