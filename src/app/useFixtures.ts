import { useEffect, useRef, useState } from 'react';
import type { MatchWeek } from './boosterCards';
import { defaultDeadlines, lockTime, type PickDeadlines } from './pickDeadlines';
import { buildApiUrl } from '../config/api';

export const IPL_SEASON = 2027;

export interface Fixture {
  matchNumber: number;
  stage: string;
  teamOne: string;
  teamTwo: string;
  venue: string;
  startsAt: string;
  weekStart: string;
  dummy: boolean;
}

export type FixtureEdit = Pick<Fixture, 'stage' | 'teamOne' | 'teamTwo' | 'venue'> & {
  matchNumber?: number;
  startsAtIst: string;
};

type Calendar = { season: number; matches: Fixture[]; weeks?: MatchWeek[]; deadlines?: PickDeadlines };
const kickoff = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true,
});

export function fixtureTeamLabel(team: string) {
  return team === 'ELW' ? 'Eliminator winner' : team;
}

export function fixtureLabel(match: Fixture) {
  return 'Match ' + match.matchNumber + ' · ' + fixtureTeamLabel(match.teamOne) + ' vs ' + fixtureTeamLabel(match.teamTwo);
}

export function kickoffLabel(match: Fixture) {
  return timeLabel(Date.parse(match.startsAt));
}

export function timeLabel(timestamp: number) {
  return kickoff.format(timestamp) + ' IST';
}

export function useFixtures(roomId?: string, revision = 0) {
  const [result, setResult] = useState<Calendar & { room: string; error: boolean }>();
  const url = buildApiUrl('/api/rooms/' + roomId + '/schedule');
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!result) return;
    const { captainMinutes, boosterMinutes } = result.deadlines ?? defaultDeadlines;
    const events = result.matches.flatMap(match =>
      [Date.parse(match.startsAt), lockTime(match, captainMinutes), lockTime(match, boosterMinutes)]);
    const next = Math.min(...events.filter(time => time > now));
    if (!Number.isFinite(next)) return;
    const delay = next - Date.now();
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(0, Math.min(delay + 100, 86400000)));
    return () => window.clearTimeout(timer);
  }, [result, now]);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!roomId) return;
    const load = async () => {
      pending.current?.abort();
      const request = new AbortController();
      pending.current = request;
      try {
        const response = await fetch(url, { signal: request.signal, cache: 'no-store' });
        if (!response.ok) throw new Error();
        const data: Calendar = await response.json();
        if (!Array.isArray(data.matches)) throw new Error();
        if (!request.signal.aborted) {
          setNow(Date.now());
          setResult({ ...data, room: roomId, error: false });
        }
      } catch {
        if (!request.signal.aborted) setResult({ season: IPL_SEASON, matches: [], room: roomId, error: true });
      }
    };
    void load();
    window.addEventListener('focus', load);
    return () => {
      pending.current?.abort();
      window.removeEventListener('focus', load);
    };
  }, [roomId, revision, url]);

  async function save(edit: FixtureEdit | MatchWeek[] | PickDeadlines, sessionKey: string) {
    if (!roomId) throw new Error('Open a room first.');
    const updatingWeeks = Array.isArray(edit);
    const updatingDeadlines = 'captainMinutes' in edit;
    const endpoint = updatingWeeks ? url + '/weeks' : updatingDeadlines ? url + '/deadlines' : url;
    const outdated = 'The auction server needs the ' + (updatingDeadlines ? 'pick deadline' : 'match-week')
      + ' update. Rebuild and restart the backend, then refresh this page.';
    const missingFeature = (updatingWeeks && !result?.weeks) || (updatingDeadlines && !result?.deadlines);
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST', credentials: 'include', signal: AbortSignal.timeout(15000),
        headers: { 'Content-Type': 'application/json', 'X-Auction-Session': sessionKey },
        body: JSON.stringify(edit),
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'TimeoutError') {
        throw new Error('The server took too long to respond. Refresh the schedule to check whether the dates were saved.');
      }
      if (missingFeature && result && !result.error) throw new Error(outdated);
      throw new Error('Could not reach the auction server. Check that it is running and that this site can connect.');
    }
    if (!response.ok) {
      if (missingFeature && (response.status === 404 || response.status === 405)) {
        throw new Error(outdated);
      }
      const reason = response.headers.get('content-type')?.startsWith('text/plain') && await response.text();
      throw new Error(reason || 'Unable to save the schedule. Refresh and try again.');
    }
    const data: Calendar = await response.json();
    pending.current?.abort();
    setNow(Date.now());
    setResult({ ...data, room: roomId, error: false });
    return data;
  }
  return result && result.room === roomId ? { ...result, save, now } : undefined;
}
