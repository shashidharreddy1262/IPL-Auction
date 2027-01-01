import assert from 'node:assert/strict';
import { test } from 'node:test';
import { preview } from '../src/app/standingScores.ts';

test('preview totals reconcile from player bonuses through matches, weeks and ranks', () => {
  const teams = ['Shunis', 'Bunty'].map((name, id) => ({
    name, id, players: [{ id: 'a', name: 'A', soldPriceCr: 4 }, { id: 'b', name: 'B', soldPriceCr: 2 }],
  }));
  const rows = preview(teams);
  assert.equal(rows[0].teamName, 'Bunty');
  assert.equal(rows[0].points, 316);
  assert.deepEqual(rows[0].weeks.map(w => w.points), [110, 206]);
  const total = items => items.reduce((n, item) => n + item.points, 0);
  for (const team of rows) {
    assert.equal(team.points, total(team.weeks));
    for (const week of team.weeks) {
      assert.equal(week.points, total(week.matches));
      for (const match of week.matches) {
        assert.equal(match.points, total(match.players));
        for (const p of match.players) {
          assert.equal(p.basePoints, total(p.contributions));
          assert.equal(p.points, p.basePoints + p.captainBonus + p.viceCaptainBonus + p.boosterBonus);
        }
      }
    }
  }
});

test('standalone preview has ten ranked teams and complete match breakdowns without a room', () => {
  const rows = preview([]);
  assert.equal(rows.length, 10);
  assert.equal(rows[0].teamName, 'Bunty');
  assert.equal(rows[0].points, 316);
  rows.forEach((team, index) => {
    assert.equal(team.rank, index + 1);
    if (index) assert.ok(team.points < rows[index - 1].points);
    assert.deepEqual(team.weeks.map(week => week.matches.length), [1, 2]);
    for (const match of team.weeks.flatMap(week => week.matches)) {
      assert.equal(match.players.length, 2);
      assert.ok(match.players.every(player => player.name && player.auctionPriceCr > 0));
    }
  });
});

test('sample matches carry the correct league for the schedule logos', () => {
  for (const league of ['IPL', 'WPL']) {
    const matches = preview([], [], league)[0].weeks.flatMap(week => week.matches);
    assert.equal(matches[0].name, 'RCB vs MI');
    assert.deepEqual(matches[0].fixture, { league, teamOne: 'RCB', teamTwo: 'MI' });
    assert.ok(matches.every(match => match.fixture.league === league && !match.name.startsWith('Sample match')));
  }
});

test('room preview follows a short opening week and a separate playoff round', () => {
  const weeks = [
    { start: '2027-04-01', end: '2027-04-02', playoffs: false },
    { start: '2027-04-04', end: '2027-04-12', playoffs: true },
  ];
  const leader = preview([], weeks)[0];
  assert.equal(leader.points, 316);
  assert.equal(leader.weeks[0].weekEnd, '2027-04-02');
  assert.equal(leader.weeks[1].playoffs, true);
  assert.equal(leader.weeks[1].matches.at(-1).kickoff, '2027-04-12T14:00:00Z');
});

test('Shubman Gill preview separates 48 base points from captaincy', () => {
  const team = preview([]).find(row => row.teamName === 'Shunis');
  const player = team.weeks[0].matches[0].players[0];
  assert.equal(player.name, 'Shubman Gill');
  assert.deepEqual(player.contributions.map(line => [line.label, line.points]), [
    ['Starting XI', 4], ['Runs', 40], ['Strike rate', 4],
  ]);
  assert.equal(player.basePoints, 48);
  assert.equal(player.points, 96);
});
