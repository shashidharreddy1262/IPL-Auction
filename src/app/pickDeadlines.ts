import type { Fixture } from './useFixtures';

export interface PickDeadlines {
  captainMinutes: number;
  boosterMinutes: number;
}

export const defaultDeadlines: PickDeadlines = { captainMinutes: 60, boosterMinutes: 60 };

export function lockTime(match: Fixture, minutes: number) {
  return Date.parse(match.startsAt) - minutes * 60_000;
}

export function captainDeadline(matches: Fixture[], minutes: number) {
  // A later game cannot reopen picks once the week's first match has locked.
  return Math.min(...matches.map(match => lockTime(match, minutes)));
}

export function opponents(matches: Fixture[], franchise: string) {
  return matches.filter(m => m.teamOne === franchise || m.teamTwo === franchise)
    .map(m => m.teamOne === franchise ? m.teamTwo : m.teamOne);
}
