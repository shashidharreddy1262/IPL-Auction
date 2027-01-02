import assert from 'node:assert/strict';
import { test } from 'node:test';
import { captainDeadline, defaultDeadlines, lockTime, opponents } from '../src/app/pickDeadlines.ts';
import { displayWeeks } from '../src/app/matchWeeks.ts';
import { weekTitle } from '../src/app/boosterCards.ts';

const opener = { teamOne: 'MI', teamTwo: 'RCB', weekStart: '2027-03-22', startsAt: '2027-03-28T19:30:00+05:30' };
const later = { teamOne: 'RR', teamTwo: 'MI', weekStart: '2027-03-22', startsAt: '2027-03-30T15:30:00+05:30' };

test('captains use the first match even if the list is unsorted, while boosters use the chosen match', () => {
  assert.equal(captainDeadline([later, opener], defaultDeadlines.captainMinutes), Date.parse('2027-03-28T13:00:00Z'));
  assert.equal(lockTime(later, defaultDeadlines.boosterMinutes), Date.parse('2027-03-30T09:00:00Z'));
  assert.equal(lockTime(later, 15), Date.parse('2027-03-30T09:45:00Z'));
  assert.equal(lockTime(opener, 0), Date.parse(opener.startsAt));
});

test('opponents include every match on either side of the fixture', () => {
  assert.deepEqual(opponents([opener, later], 'MI'), ['RCB', 'RR']);
  assert.deepEqual(opponents([opener, later], 'RCB'), ['MI']);
  assert.deepEqual(opponents([opener, later], 'CSK'), []);
});

test('history numbers default weeks in date order and preserves custom date ranges', () => {
  const second = { ...later, weekStart: '2027-03-29' };
  const weeks = displayWeeks([second, opener, second]);
  assert.equal(weeks.length, 2);
  assert.match(weekTitle(second.weekStart, weeks), /^Week 2 · /);
  const saved = [{ start: opener.weekStart, end: '2027-04-02', playoffs: false }];
  assert.deepEqual(displayWeeks([opener, later], saved), saved);
  assert.match(weekTitle(opener.weekStart, saved), /^Week 1 · .*Mar.*Apr/);
});
