import assert from 'node:assert/strict';
import { test } from 'node:test';
import { legacyResultsPage, resultsView, roomPath, indiaDateTime, secondTradeDateError, tradeDateError } from '../src/app/roomAccess.ts';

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

test('trade dates use IST even across midnight', () => {
  assert.equal(indiaDateTime(now), start);
  assert.equal(tradeDateError(start, end, '', '', now), '');
  assert.equal(tradeDateError(start, end, end, later, now), '');
});

test('reject closed, reversed, incomplete and overlapping windows', () => {
  assert.match(tradeDateError('2027-03-15T10:00', start, '', '', now), /future/);
  assert.match(tradeDateError(end, start, '', '', now), /close after/);
  assert.match(tradeDateError(start, end, later, '', now), /second/);
  assert.match(tradeDateError(start, end, start, later, now), /overlap/);
  assert.match(tradeDateError(start, end, later, end, now), /second/);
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

test('a second window can be added after the published first window has closed', () => {
  const afterFirst = Date.parse('2027-03-30T10:00Z');
  assert.equal(secondTradeDateError(end, '2027-04-01T18:00', later, afterFirst), '');
  assert.match(secondTradeDateError(end, start, later, afterFirst), /overlap/);
  assert.match(secondTradeDateError(end, end, '2027-03-29T18:00', afterFirst), /future/);
});
