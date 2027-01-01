import type { League } from './leagues';
import type { Booster, MatchWeek } from './boosterCards';

type SquadPlayer = { id: string; name: string; soldPriceCr: number | null };
export type Squad = { id: string | number; name: string; players: SquadPlayer[] };
export interface Contribution {
  label: string;
  calculation: string;
  points: number;
}

export interface PlayerScore {
  playerId: string;
  name: string;
  auctionPriceCr: number | null;
  runs: number;
  fours: number;
  sixes: number;
  wickets: number;
  basePoints: number;
  breakdown?: Record<string, number> | null;
  contributions?: Contribution[] | null;
  captainBonus: number;
  viceCaptainBonus: number;
  booster: Booster | null;
  boosterBonus: number;
  points: number;
}
export interface MatchScore {
  fixture?: { league: League; teamOne: string; teamTwo: string };
  matchId: string;
  name: string;
  kickoff: string;
  rules?: { run: number; boundary: number; six?: number; wicket: number } | null;
  provisional: boolean;
  points: number;
  players: PlayerScore[];
}
export interface WeekScore {
  weekNumber?: number | null;
  weekEnd?: string | null;
  playoffs?: boolean;
  weekStart: string;
  points: number;
  matches: MatchScore[];
}
export interface Entry {
  teamId: string | number;
  teamName: string;
  rank: number;
  points: number;
  weeks: WeekScore[];
}
export interface Board {
  firstWeek?: string;
  matchCount?: number;
  sample: boolean;
  provisional: boolean;
  leaderboard: Entry[];
}

export const points = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format;
const sum = (rows: { points: number }[]) => rows.reduce((total, row) => total + row.points, 0);

// Preview calculations use the same stacking order as the server and never enter saved scores.
function exampleLine(player: SquadPlayer | undefined, base: number, captain: boolean, doubled: boolean): PlayerScore {
  const captainBonus = captain ? base : 0;
  const viceCaptainBonus = captain ? 0 : base / 2;
  const subtotal = base + captainBonus + viceCaptainBonus;
  const fastInnings = base === 48;
  const fours = fastInnings ? 0 : Math.max(0, Math.floor((base - 4) / 12));
  const runs = base - 4 - (fastInnings ? 4 : 0) - 2 * fours;
  const contributions: Contribution[] = [
    { label: 'Starting XI', calculation: 'Named in the starting XI', points: 4 },
    { label: 'Runs', calculation: runs + ' × 1', points: runs },
  ];
  if (fours) contributions.push({ label: 'Fours', calculation: fours + ' × 2', points: fours * 2 });
  if (fastInnings) contributions.push({
    label: 'Strike rate', calculation: '40 off 22 balls · 181.82 · 170 or higher', points: 4,
  });
  return {
    playerId: player?.id ?? (captain ? 'example-c' : 'example-vc'),
    name: player?.name ?? (captain ? 'Sample captain' : 'Sample vice-captain'),
    auctionPriceCr: player?.soldPriceCr ?? null,
    runs, fours, sixes: 0, wickets: 0, basePoints: base, contributions, captainBonus, viceCaptainBonus,
    booster: doubled ? 'DOUBLE_POWER' : null, boosterBonus: doubled ? subtotal : 0,
    points: doubled ? subtotal * 2 : subtotal,
  };
}

const sampleSquads: Squad[] = [
  ['Shunis', 'Shubman Gill', 'Jos Buttler'],
  ['Bunty', 'Virat Kohli', 'Travis Head'],
  ['Royal Strikers', 'Rohit Sharma', 'Suryakumar Yadav'],
  ['Blue Falcons', 'Rishabh Pant', 'Nicholas Pooran'],
  ['City Kings', 'Sanju Samson', 'Yashasvi Jaiswal'],
  ['Power Hitters', 'Shreyas Iyer', 'Prabhsimran Singh'],
  ['Super Sixes', 'Abhishek Sharma', 'Heinrich Klaasen'],
  ['Golden Eagles', 'Ruturaj Gaikwad', 'Shivam Dube'],
  ['Night Owls', 'KL Rahul', 'Axar Patel'],
  ['Boundary Riders', 'Rajat Patidar', 'Phil Salt'],
].map(([name, captain, vice], id) => ({
  id, name,
  players: [
    { id: 'captain-' + id, name: captain, soldPriceCr: 18 - id },
    { id: 'vice-' + id, name: vice, soldPriceCr: 10 - id / 2 },
  ],
}));

const sampleFixtures = {
  IPL: [['RCB', 'MI'], ['CSK', 'RR'], ['GT', 'DC']],
  WPL: [['RCB', 'MI'], ['DC', 'RCB'], ['GG', 'RCB']],
} as const;

export function preview(squads: Squad[], periods: MatchWeek[] = [], league: League = 'IPL'): Entry[] {
  const teams = squads.length ? squads : sampleSquads;
  return [...teams].sort((a, b) => Number(a.id) - Number(b.id)).map((team, index) => {
    const offset = (index + teams.length - 1) % teams.length;
    function match(number: number, date: string, first: number, second: number, doubled = false, time = '14:00'): MatchScore {
      const players = [
        exampleLine(team.players[0], first, true, doubled),
        exampleLine(team.players[1], second, false, doubled),
      ];
      const [teamOne, teamTwo] = sampleFixtures[league][number - 1];
      return {
        fixture: { league, teamOne, teamTwo },
        matchId: 'example-' + number, name: teamOne + ' vs ' + teamTwo, kickoff: date + 'T' + time + ':00Z',
        players, points: sum(players), provisional: false, rules: { run: 1, boundary: 2, six: 4, wicket: 25 },
      };
    }
    const opening = periods[0];
    const next = periods[1] ?? opening;
    // Shubman Gill's standalone example shows the starting XI and high strike-rate bonus.
    const firstBase = !squads.length && index === 0 ? 48 : 40 - offset * 2;
    const firstMatch = match(1, opening?.start ?? '2027-03-28', firstBase, 20);
    const laterMatches = [
      match(2, next?.start ?? '2027-03-30', 25 - offset, 12, false, next && (next.start === next.end || next === opening) ? '10:00' : '14:00'),
      match(3, next?.end ?? '2027-04-02', 30 - offset, 6, true),
    ];
    const groups = periods.length === 1 ? [[firstMatch, ...laterMatches]] : [[firstMatch], laterMatches];
    const weeks = groups.map((matches, i) => ({
      weekStart: periods[i]?.start ?? (i === 0 ? '2027-03-22' : '2027-03-29'),
      weekEnd: periods[i]?.end, weekNumber: i + 1, playoffs: periods[i]?.playoffs,
      matches, points: sum(matches),
    }));
    return { teamId: team.id, teamName: team.name, points: sum(weeks), weeks };
  }).sort((a, b) => b.points - a.points).map((entry, i) => ({ ...entry, rank: i + 1 }));
}
