import assert from 'node:assert/strict';
import { test } from 'node:test';
import { roomPath, indiaDateTime, tradeDateError } from '../src/app/roomAccess.ts';

test('room links use account membership without putting credentials in the URL', () => {
  const room = { roomCode: '1234abcd', displayName: 'Bunty' };
  for (const status of ['NOT_STARTED', 'RUNNING', 'PAUSED']) {
    assert.equal(roomPath({ ...room, status }), '/room/1234abcd');
  }
  assert.equal(roomPath({ ...room, status: 'ENDED' }), '/results/1234abcd');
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
