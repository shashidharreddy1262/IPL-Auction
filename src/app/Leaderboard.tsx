import { useEffect, useState } from 'react';
import { ArrowPathIcon, TrophyIcon } from '@heroicons/react/24/outline';
import { buildApiUrl } from '../config/api';
import './Leaderboard.css';

type Team = { id: string | number; name: string };
type Entry = { teamId: string | number; teamName: string; rank: number; points: number };
interface Board {
  matchName: string;
  sample: boolean;
  provisional: boolean;
  leaderboard: Entry[];
}

type ResponseState = Board | 'missing' | 'error' | 'loading';
const pointFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });

// The same room gets the same preview across browsers. No test points are saved.
function preview(teams: Team[]): Entry[] {
  const scores = [238.5, 316, 189, 270, 162, 145.5, 222, 283.5, 197, 114];
  return [...teams]
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((team, i) => ({ teamId: team.id, teamName: team.name, points: scores[i] }))
    .sort((a, b) => b.points - a.points)
    .map((team, i) => ({ ...team, rank: i + 1 }));
}

export default function Leaderboard({ roomId, teams }: { roomId: string; teams: Team[] }) {
  const [board, setBoard] = useState<ResponseState>('loading');
  const [attempt, setAttempt] = useState(0);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(buildApiUrl(`/api/rooms/${roomId}/leaderboard`), {
          signal: controller.signal, cache: 'no-store',
        });
        const body = await response.json();
        if (controller.signal.aborted) return;
        if (response.status === 503 && body.error === 'REPORT_NOT_READY') {
          setBoard('missing');
        } else if (response.ok && Array.isArray(body.leaderboard) && body.leaderboard.length) {
          setBoard(body);
        } else {
          setBoard('error');
        }
      } catch {
        if (!controller.signal.aborted) setBoard('error');
      }
    }
    void load();
    return () => controller.abort();
  }, [roomId, attempt]);

  const report = typeof board === 'object' ? board : null;
  const noPoints = report?.leaderboard.every(row => row.points === 0);
  const demo = board === 'missing' || (noPoints && (report?.sample || showPreview));
  const rows = demo ? preview(teams) : report?.leaderboard ?? [];

  return (
    <section className="results-panel room-leaderboard" aria-labelledby="leaderboard-title">
      <div className="standings-heading">
        <div>
          <h2 id="leaderboard-title"><TrophyIcon />Leaderboard</h2>
          {demo ? (
            <p><strong>Test scores</strong> Preview using this room’s teams. No fantasy points have been awarded.</p>
          ) : report && (
            <p>
              {report.sample && <strong>Sample match</strong>}
              {report.matchName} · {report.provisional ? 'Provisional' : 'Final'} match scores
            </p>
          )}
        </div>
        <button type="button" disabled={board === 'loading'} onClick={() => {
          setBoard('loading');
          setShowPreview(false);
          setAttempt(value => value + 1);
        }}>
          <ArrowPathIcon />Refresh
        </button>
      </div>
      {board === 'loading' && <p className="results-note" role="status">Loading fantasy points…</p>}
      {board === 'error' && <p role="alert" className="results-note">Could not load the leaderboard. Try refreshing.</p>}
      {noPoints && !demo && (
        <button type="button" className="score-preview" onClick={() => setShowPreview(true)}>Preview test scores</button>
      )}
      {rows.length > 0 && (
        <table aria-label={demo ? 'Test fantasy standings' : 'Match fantasy standings'}>
          <thead><tr><th>Rank</th><th>Team</th><th>Fantasy points</th></tr></thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.teamId} data-rank={row.rank}>
                <td><span>{row.rank}</span></td>
                <th scope="row">{row.teamName}</th>
                <td>{pointFormat.format(row.points)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
