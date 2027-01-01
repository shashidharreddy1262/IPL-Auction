import assert from 'node:assert/strict';
import { test } from 'node:test';
import { auctionSetsFor } from '../src/app/auctionSets.ts';

test('preview orders sets numerically, keeps player order and uses the majority set label', () => {
  const rows = [
    { name: 'A', setId: 'set_3', setContains: 'Marquee players 3' },
    { name: 'B', set_number: 1, set_contains: 'Marquee Players' },
    { name: 'C', setId: 'set3', setContains: 'Batters' },
    { name: 'D', setNumber: 3, setContains: 'Batters' },
    { name: 'Sold earlier', setId: 'reauction' },
  ];
  const groups = auctionSetsFor(rows);
  assert.deepEqual(groups.map(group => [group.number, group.title]), [[1, 'Marquee Players'], [3, 'Batters']]);
  assert.deepEqual(groups[1].players.map(player => player.name), ['A', 'C', 'D']);
});

test('unlabelled and empty catalogs remain usable', () => {
  assert.deepEqual(auctionSetsFor([]), []);
  const [group] = auctionSetsFor([{ name: 'A' }, { name: '' }]);
  assert.equal(group.title, 'Players');
  assert.equal(group.players.length, 1);
});
