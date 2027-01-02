export type Booster = 'DOUBLE_POWER' | 'INDIAN_WARRIOR' | 'OVERSEAS_STARS';

export const boosterNames: Record<Booster, string> = {
  DOUBLE_POWER: 'Double Power',
  INDIAN_WARRIOR: 'Indian Stars',
  OVERSEAS_STARS: 'Overseas Stars',
};

export interface MatchWeek {
  start: string;
  end: string;
  playoffs: boolean;
}

export function weekTitle(start: string, weeks: MatchWeek[] = []) {
  const index = weeks.findIndex(w => w.start === start);
  if (index < 0) return weekLabel(start);
  const week = weeks[index];
  return 'Week ' + (index + 1) + (week.playoffs ? ' · Playoffs' : '') + ' · ' + weekLabel(start, week.end);
}

export function weekLabel(week: string, through?: string | null) {
  const start = new Date(week);
  const end = new Date(through || week);
  if (!through) end.setUTCDate(end.getUTCDate() + 6);
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .formatRange(start, end);
}
