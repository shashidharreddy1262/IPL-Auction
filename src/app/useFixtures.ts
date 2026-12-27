import { useEffect, useState } from 'react';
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

export function useFixtures(season?: number) {
  const [result, setResult] = useState<{ season: number; matches: Fixture[]; error: boolean }>();

  useEffect(() => {
    if (!season) return;
    const request = new AbortController();
    fetch(buildApiUrl(`/api/seasons/${season}/schedule`), { signal: request.signal })
      .then(response => {
        if (!response.ok) throw new Error('Schedule unavailable');
        return response.json();
      })
      .then(data => {
        if (data.season !== season || !Array.isArray(data.matches)) throw new Error('Invalid schedule');
        if (!request.signal.aborted) setResult({ season, matches: data.matches, error: false });
      })
      .catch(() => {
        if (!request.signal.aborted) setResult({ season, matches: [], error: true });
      });
    return () => request.abort();
  }, [season]);

  return result?.season === season ? result : undefined;
}
