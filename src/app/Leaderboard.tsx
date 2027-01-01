import { useEffect, useId, useState } from 'react';
import { ArrowPathIcon, CalendarDaysIcon, MinusIcon, PlusIcon, TrophyIcon } from '@heroicons/react/24/outline';
import { FixtureTeams } from './FixtureDetails';
import type { League } from './leagues';
import { buildApiUrl } from '../config/api';
import { boosterNames, weekLabel, type MatchWeek } from './boosterCards';
import { points, preview, type Board, type Entry, type MatchScore, type PlayerScore, type Squad, type WeekScore } from './standingScores';
import './Leaderboard.css';

type ResponseState = Board | 'missing' | 'error' | 'loading';
const when = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true,
});

function Toggle({ open }: { open: boolean }) {
  const Icon = open ? MinusIcon : PlusIcon;
  return <Icon className="standings-toggle" aria-hidden="true" />;
}

function signed(value: number) {
  return (value > 0 ? '+' : '') + points(value);
}

function PlayerLine({ player }: { player: PlayerScore }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const name = player.name || player.playerId;
  const lines = player.contributions?.length ? player.contributions
    : Object.entries(player.breakdown ?? {}).map(([label, value]) => ({ label, calculation: '', points: value }));

  return (
    <article className="score-player">
      <div>
        <h4>{name}</h4>
        <small>{player.runs} runs · {player.fours} fours · {player.sixes} sixes · {player.wickets} wickets</small>
      </div>
      <dl>
        <div className="score-base">
          <dt>Base points</dt>
          <dd>
            <button type="button" className="base-toggle" aria-expanded={open} aria-controls={panelId}
              aria-label={name + ' base points, ' + points(player.basePoints)} onClick={() => setOpen(!open)}>
              {points(player.basePoints)} <Toggle open={open} />
            </button>
          </dd>
        </div>
        <div><dt>Captain 2×</dt><dd>{signed(player.captainBonus)}</dd></div>
        <div><dt>Vice-captain 1.5×</dt><dd>{signed(player.viceCaptainBonus)}</dd></div>
        <div><dt>{player.booster ? boosterNames[player.booster] : 'Booster'}</dt><dd>{signed(player.boosterBonus)}</dd></div>
        <div><dt>Total</dt><dd>{points(player.points)}</dd></div>
      </dl>
      <div id={panelId} className="base-breakdown" hidden={!open}>
        {open && (lines.length ? (
          <table aria-label={name + ' base points breakdown'}>
            <thead><tr><th>Condition</th><th>Calculation</th><th>Points</th></tr></thead>
            <tbody>
              {lines.map((line, index) => (
                <tr key={index}>
                  <th scope="row">{line.label}</th>
                  <td>{line.calculation || 'Recorded total'}</td>
                  <td data-penalty={line.points < 0}>{signed(line.points)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><th colSpan={2} scope="row">Base points before bonuses</th><td>{points(player.basePoints)}</td></tr></tfoot>
          </table>
        ) : <p className="score-hint">{player.contributions && player.basePoints === 0
          ? 'No base scoring conditions were met.' : 'This report has no itemized base points.'}</p>)}
      </div>
    </article>
  );
}

function MatchPoints({ match }: { match: MatchScore }) {
  const [open, setOpen] = useState(false);
  const base = match.players.reduce((n, p) => n + p.basePoints, 0);
  const captain = match.players.reduce((n, p) => n + p.captainBonus, 0);
  const vice = match.players.reduce((n, p) => n + p.viceCaptainBonus, 0);
  const booster = match.players.reduce((n, p) => n + p.boosterBonus, 0);
  return (
    <div className="score-match">
      <button type="button" className="score-row" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>
          {match.fixture ? <FixtureTeams {...match.fixture} /> : match.name || 'Match'}
          <small>{when.format(new Date(match.kickoff))} IST{match.provisional && ' · Provisional'}</small>
        </span>
        <strong>{points(match.points)} pts</strong><Toggle open={open} />
      </button>
      {open && (!match.players.length ? <p className="score-hint">No players from this squad matched the scorecard.</p> :
        <div className="score-lines">
          <p className="score-equation">
            {points(base)} base · {signed(captain)} captain · {signed(vice)} vice-captain · {signed(booster)} booster
            <strong> = {points(match.points)} pts</strong>
          </p>
          {match.rules && (
            <p className="score-hint">Base scoring · {signed(match.rules.run)} per run · {signed(match.rules.boundary)} per four
              {' '}· {signed(match.rules.six ?? match.rules.boundary)} per six · {signed(match.rules.wicket)} per wicket</p>
          )}
          {match.players.map(player => <PlayerLine key={player.playerId} player={player} />)}
          <p className="score-hint">Open Base points to see each scoring rule. Boosters apply after captain and vice-captain bonuses.</p>
        </div>
      )}
    </div>
  );
}

function WeekPoints({ week, first }: { week: WeekScore; first: string }) {
  const [open, setOpen] = useState(false);
  const number = week.weekNumber ?? 1 + Math.round((Date.parse(week.weekStart) - Date.parse(first)) / 604800000);
  return (
    <div className="score-week">
      <button type="button" className="score-row" aria-expanded={open} onClick={() => setOpen(!open)}>
        <CalendarDaysIcon aria-hidden="true" />
        <span>{week.playoffs ? 'Playoffs' : 'Week ' + number}<small>{weekLabel(week.weekStart, week.weekEnd)}</small></span>
        <strong>{points(week.points)} pts</strong><Toggle open={open} />
      </button>
      {open && week.matches.map(match => <MatchPoints key={match.matchId} match={match} />)}
    </div>
  );
}

function Standing({ row, first }: { row: Entry; first?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <li data-rank={row.rank}>
      <button type="button" className="score-row standings-team" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="score-rank">{row.rank}</span>
        <span>{row.teamName}</span>
        <strong>{points(row.points)} <small>pts</small></strong><Toggle open={open} />
      </button>
      {open && <div className="score-weeks">
        {row.weeks.map(week => <WeekPoints key={week.weekStart} week={week} first={first ?? row.weeks[0].weekStart} />)}
      </div>}
    </li>
  );
}

export default function Leaderboard({ roomId, teams, weeks, league = 'IPL' }: { league?: League; roomId?: string; teams: Squad[]; weeks?: MatchWeek[] }) {
  const [board, setBoard] = useState<ResponseState>(roomId ? 'loading' : 'missing');
  const [attempt, setAttempt] = useState(0);
  const [showActual, setShowActual] = useState(false);
  useEffect(() => {
    if (!roomId) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(buildApiUrl(`/api/rooms/${roomId}/leaderboard/season`), {
          signal: controller.signal, cache: 'no-store',
        });
        const body = await response.json();
        if (controller.signal.aborted) return;
        if (response.status === 503 && body?.error === 'REPORT_NOT_READY') setBoard('missing');
        else if (response.ok && Array.isArray(body?.leaderboard)) {
          setBoard(body.leaderboard.length ? body : 'missing');
        } else setBoard('error');
      } catch {
        if (!controller.signal.aborted) setBoard('error');
      }
    }
    void load();
    return () => controller.abort();
  }, [roomId, attempt]);

  const report = typeof board === 'object' ? board : null;
  const noPoints = report?.leaderboard.every(row => row.points === 0);
  const demo = board === 'missing' || board === 'error' || (noPoints && !showActual);
  const rows = demo ? preview(teams, weeks, league) : report?.leaderboard ?? [];
  return (
    <section className="results-panel room-leaderboard" aria-labelledby="leaderboard-title">
      <div className="standings-heading">
        <div>
          <span className="score-eyebrow"><TrophyIcon aria-hidden="true" />{demo ? 'Sample standings' : report?.sample ? 'Sample match' : 'Leaderboard'}</span>
          <h2 id="leaderboard-title">Season <em>standings</em></h2>
        </div>
        {roomId && <button type="button" disabled={board === 'loading'} onClick={() => {
          setBoard('loading');
          setShowActual(false);
          setAttempt(value => value + 1);
        }}><ArrowPathIcon aria-hidden="true" />Refresh</button>}
      </div>
      {board === 'loading' && <p className="results-note" role="status">Loading fantasy points…</p>}
      {board === 'error' && <p role="status" className="results-note">Room scores are unavailable. Refresh to try again.</p>}
      {rows.length > 0 && <>
        <p className="score-caption">
          {demo ? (teams.length ? 'Sample scores for your teams' : '10 sample teams') + (weeks?.length === 1 ? ' · 1 week' : ' · 2 weeks') + ' · 3 matches · No points awarded.'
            : (report?.matchCount ?? 1) + ((report?.matchCount ?? 1) === 1 ? ' match' : ' matches') + (report?.provisional ? ' · Includes provisional scores' : ' · Final scores')}
          <span>Select a team, week and match, then open Base points for the calculation.</span>
        </p>
        {noPoints && <button type="button" className="score-preview" onClick={() => setShowActual(value => !value)}>
          {demo ? 'View original scores' : 'View sample standings'}
        </button>}
        <ol className="standings-list" key={demo ? 'demo' : 'season'}>
          {rows.map(row => <Standing key={row.teamId} row={row} first={demo ? undefined : report?.firstWeek} />)}
        </ol>
      </>}
    </section>
  );
}
