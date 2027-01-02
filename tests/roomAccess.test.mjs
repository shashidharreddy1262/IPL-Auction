import assert from 'node:assert/strict';
import { test } from 'node:test';
import { legacyResultsPage, resultsView, roomPath, indiaDateTime, nextTradeOpening, tradeScheduleError } from '../src/app/roomAccess.ts';

test('room links use account membership without putting credentials in the URL', () => {
  const room = { roomCode: '1234abcd', displayName: 'Bunty' };
  for (const status of ['NOT_STARTED', 'RUNNING', 'PAUSED']) {
    assert.equal(roomPath({ ...room, status }), '/room/1234abcd');
  }
  assert.equal(roomPath({ ...room, status: 'ENDED' }), '/leaderboard/1234abcd');
});

const now = Date.parse('2027-03-15T19:00Z');
const start = '2027-03-16T00:30';
const end = '2027-03-27T18:00';
const later = '2027-04-15T18:00';

const dates = (opensAt, closesAt) => ({ opensAt, closesAt });

test('trade dates use IST and allow any number of adjacent windows', () => {
  assert.equal(indiaDateTime(now), start);
  assert.equal(tradeScheduleError([dates(start, end)], [], now), '');
  const schedule = [dates(start, end), dates(end, later), dates(later, '2027-05-01T10:00')];
  assert.equal(tradeScheduleError(schedule, [], now), '');
});

test('reject closed, reversed, incomplete and overlapping windows', () => {
  assert.match(tradeScheduleError([], [], now), /Add/);
  assert.match(tradeScheduleError([dates('2027-03-15T10:00', start)], [], now), /future/);
  assert.match(tradeScheduleError([dates(end, start)], [], now), /close after/);
  assert.match(tradeScheduleError([dates(start, end), dates(later, '')], [], now), /Window 2/);
  assert.match(tradeScheduleError([dates(start, end), dates(start, later)], [], now), /overlap/);
  assert.match(tradeScheduleError([dates(start, end), dates(end, later), dates(end, later)], [], now), /Window 3.*overlap/);
});

test('leaderboard and management have separate routes even with a copied view parameter', () => {
  for (const view of ['management', 'trades', 'picks', 'schedule']) {
    assert.equal(legacyResultsPage(view), 'team-management');
    assert.equal(resultsView('leaderboard', view, true, true), 'leaderboard');
  }
  assert.equal(resultsView('leaderboard', 'rules', true, true), 'rules');
  assert.equal(resultsView('leaderboard', 'rules', false, false), 'rules');
  for (const view of ['squad', 'leaderboard', 'rules']) {
    assert.equal(legacyResultsPage(view), 'leaderboard');
    assert.equal(resultsView('team-management', view, true, true), null);
  }
  assert.equal(resultsView('team-management', null, true, true), 'picks');
  assert.equal(resultsView('team-management', null, true, false), 'picks');
  assert.equal(resultsView('team-management', null, false, true), null);
  assert.equal(resultsView('team-management', 'picks', false, true), null);
  assert.equal(resultsView('team-management', 'trades', true, false), 'trades');
  assert.equal(resultsView('team-management', 'schedule', true, false), null);
  assert.equal(resultsView('team-management', 'schedule', true, true), 'schedule');
});

test('new dates follow the last published close, rounded up to a whole IST minute', () => {
  const afterFirst = Date.parse('2027-03-30T10:00Z');
  const first = dates('2027-03-16T00:00Z', '2027-03-27T12:30Z');
  assert.equal(tradeScheduleError([dates('2027-04-01T18:00', later)], [first], afterFirst), '');
  assert.match(tradeScheduleError([dates(start, later)], [first], afterFirst), /overlap/);
  assert.match(tradeScheduleError([dates(end, '2027-03-29T18:00')], [first], afterFirst), /future/);
  const second = dates('2027-04-01T12:30Z', '2027-04-15T12:30:01Z');
  const published = [first, second];
  assert.equal(nextTradeOpening(second.closesAt), '2027-04-15T18:01');
  assert.match(tradeScheduleError([dates(later, '2027-04-16T18:00')], published, afterFirst), /Window 3.*overlap/);
  assert.equal(tradeScheduleError([dates('2027-04-15T18:01', '2027-04-16T18:00')], published, afterFirst), '');
});
