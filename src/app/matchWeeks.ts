import type { MatchWeek } from './boosterCards';
import type { Fixture } from './useFixtures';

export function shift(date: string, days: number) {
  const value = Date.parse(date);
  return Number.isFinite(value) ? new Date(value + days * 86400000).toISOString().slice(0, 10) : '';
}

// Default Monday weeks have no saved rows. Number them using the whole schedule, before filtering.
export function displayWeeks(matches: Fixture[], saved?: MatchWeek[]): MatchWeek[] {
  if (saved?.length) return saved;
  return [...new Set(matches.map(match => match.weekStart))].sort()
    .map(start => ({ start, end: shift(start, 6), playoffs: false }));
}

// The schedule API supplies IST offsets. Group by the date in India, even in a different browser timezone.
export function matchDay(match: Fixture) {
  return new Date(Date.parse(match.startsAt) + 19800000).toISOString().slice(0, 10);
}

export function suggestWeeks(matches: Fixture[], weekday: number, now: number): MatchWeek[] {
  const league = matches.filter(m => m.stage === 'League');
  const playoffs = matches.filter(m => m.stage !== 'League');
  if (!league.length) return [];
  const last = matchDay(league[league.length - 1]);
  const started = league.filter(m => Date.parse(m.startsAt) <= now);
  const locked = [...new Set(started.map(m => m.weekStart))];
  const weeks: MatchWeek[] = locked.slice(0, -1).map((start, i) =>
    ({ start, end: shift(locked[i + 1], -1), playoffs: false }));
  let start = locked[locked.length - 1] ?? matchDay(league[0]);
  const anchor = started.length ? matchDay(started[started.length - 1]) : start;
  let next = shift(anchor, (weekday - new Date(anchor).getUTCDay() + 7) % 7 || 7);
  while (start <= last) {
    weeks.push({ start, end: next > last ? last : shift(next, -1), playoffs: false });
    start = next;
    next = shift(next, 7);
  }
  if (playoffs.length) {
    weeks.push({ start: matchDay(playoffs[0]), end: matchDay(playoffs[playoffs.length - 1]), playoffs: true });
  }
  return weeks;
}

export function weekIssue(weeks: MatchWeek[], matches: Fixture[], now: number) {
  if (!weeks.length || weeks[0].playoffs) return 'Add a league week first.';
  for (const [index, row] of weeks.entries()) {
    if (!row.start || !row.end || row.start > row.end) return 'Check the dates for week ' + (index + 1) + '.';
    if (index && row.start <= weeks[index - 1].end) return 'Week dates cannot overlap.';
  }
  for (const match of matches) {
    const date = matchDay(match);
    const week = weeks.find(w => w.start <= date && date <= w.end);
    if (!week || week.playoffs !== (match.stage !== 'League')) {
      return 'Include match ' + match.matchNumber + ' (' + date + ') in a ' + (match.stage === 'League' ? 'league' : 'playoff') + ' week.';
    }
    if (Date.parse(match.startsAt) <= now && week.start !== match.weekStart) {
      return 'Match ' + match.matchNumber + ' has started. Keep its week starting on ' + match.weekStart + '.';
    }
  }
  return '';
}
