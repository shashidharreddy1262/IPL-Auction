import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchPoints, matchStandings, practiceBudget, shots } from '../src/app/practice.ts';
import { getNextBid, getNextBidIncrement, stepBasePrice } from '../src/utils/auction.ts';

test('the next raise changes when a bid reaches a new range', () => {
  for (const [before, limit, increment] of [[0.95, 1, 0.10], [4.9, 5, 0.20], [9.8, 10, 0.25]]) {
    assert.equal(getNextBid(before, 0.5), limit);
    assert.equal(getNextBidIncrement(limit), increment);
    assert.equal(getNextBid(limit, 0.5), limit + increment);
  }
});

test('practice spending respects the minimum and the purse for either league', () => {
  for (const minimum of [8, 20]) {
    const start = practiceBudget(80, minimum, []);
    assert.equal(start.options[0].status, 'Keep ₹2 Cr');
    assert.equal(start.options[1].status, 'Buy');
    const first = practiceBudget(80, minimum, [1]);
    assert.equal(first.options[0].status, 'Over budget');
    assert.equal(first.options[1].status, 'Bought');
    assert.equal(first.needed, 1);
    const final = practiceBudget(80, minimum, [1, 2]);
    assert.equal(final.count, minimum);
    assert.equal(final.remaining, 2);
    assert.equal(final.needed, 0);
    assert.equal(practiceBudget(120, minimum, []).options[0].status, 'Buy');
  }
});

test('practice rankings count boundary runs and bonuses, wickets and ties', () => {
  assert.deepEqual(shots.map(matchPoints), [1, 6, 8, 25]);
  assert.equal(matchPoints({ runs: 50, boundaries: 5, wickets: 1 }), 85);
  assert.deepEqual(matchStandings(32).map(row => row.rank), [1, 1, 3]);
  assert.equal(matchStandings(0)[2].team, 'You');
  assert.equal(matchStandings(33)[0].team, 'You');
});

test('base price steps back through each auction tier without floating point drift', () => {
  for (const [before, after] of [[0.95, 1], [1, 1.1], [2, 2.1], [4.9, 5], [5, 5.2], [9.8, 10], [10, 10.25]]) {
    assert.equal(stepBasePrice(before, 1), after);
    assert.equal(stepBasePrice(after, -1), before);
  }
  assert.equal(stepBasePrice(0.05, -1), 0.05);
});
