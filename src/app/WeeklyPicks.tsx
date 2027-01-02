import { useEffect, useEffectEvent, useState } from 'react';
import { CalendarDaysIcon, CheckCircleIcon, CheckIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import type { League } from './leagues';
import { fixtureLabel, fixtureTeamLabel, kickoffLabel, timeLabel, useFixtures, type Fixture } from './useFixtures';
import { captainDeadline, defaultDeadlines, lockTime, opponents } from './pickDeadlines';
import { displayWeeks } from './matchWeeks';
import BoosterDeck from './BoosterDeck';
import FixtureDetails from './FixtureDetails';
import BoosterHistory from './BoosterHistory';
import BoosterPicker from './BoosterPicker';
import type { Player, TeamWithPlayers } from '../types';
import type { useAuctionConnection } from './useAuctionConnection';
import { weekTitle, boosterNames, type Booster } from './boosterCards';

interface Props {
  league: League;
  socket: ReturnType<typeof useAuctionConnection>;
  team?: TeamWithPlayers;
  roomId: string;
  hasFixtures: boolean;
}

type Schedule = NonNullable<Props['socket']['schedule']>;

interface PickRequest {
  weekStart: string;
  captainId?: string;
  viceCaptainId?: string;
  booster?: Booster;
  matchNumber?: number;
}

export default function WeeklyPicks({ league, socket, team, roomId, hasFixtures }: Props) {
  const fixtures = useFixtures(hasFixtures ? roomId : undefined, socket.fixtureRevision);
  const [week, setWeek] = useState('');
  const { schedule, publish } = socket;
  const [request, setRequest] = useState<PickRequest>();
  const confirmed = !!request && !socket.error && socket.connection === 'Connected'
    && (!request.booster || schedule?.boosterMatches?.[request.booster] === request.matchNumber)
    && (!request.captainId || !!schedule?.selections.some(s => s.weekStart === request.weekStart
      && s.captainId === request.captainId && s.viceCaptainId === request.viceCaptainId));

  useEffect(() => {
    if (!request) return;
    const timeout = window.setTimeout(() => setRequest(undefined), confirmed ? 4000 : 20000);
    return () => window.clearTimeout(timeout);
  }, [request, confirmed]);
  const current = schedule?.currentWeek;
  const customEnd = schedule?.weeks?.find(w => w.start === current)?.end;
  const refreshWeek = useEffectEvent(() => publish('picks'));
  useEffect(() => {
    if (!current || socket.connection !== 'Connected') return;
    // Refresh at the next IST date boundary, including short opening weeks and playoff gaps.
    const day = 86400000;
    const offset = 5.5 * 3600000;
    const next = customEnd ? Date.parse(customEnd + 'T00:00:00+05:30') + day
      : (Math.floor((Date.now() + offset) / day) + 1) * day - offset;
    const timer = window.setTimeout(() => refreshWeek(), Math.min(2147483647, Math.max(1000, next - Date.now() + 1000)));
    return () => window.clearTimeout(timer);
  }, [current, customEnd, socket.connection, schedule]);
  if (!schedule || !team) return <p role="status">Loading weekly picks…</p>;

  if (!schedule.boosterWeeks || !schedule.boosterMatches) return <p role="alert">Weekly picks require the updated auction server.</p>;
  const { currentWeek, selections, boosterWeeks, boosterMatches } = schedule;
  const allMatches = fixtures?.matches ?? [];
  const { captainMinutes, boosterMinutes } = fixtures?.deadlines ?? defaultDeadlines;
  const now = fixtures?.now ?? 0;
  const assigned = Object.values(boosterWeeks);
  const reserved = new Set((Object.keys(boosterMatches) as Booster[]).map(card => boosterWeeks[card]));
  const periods = displayWeeks(allMatches, fixtures?.weeks ?? schedule.weeks);
  const options = periods.map(w => w.start).filter(day => day >= currentWeek);
  const weekStart = options.includes(week) ? week : options[0] ?? currentWeek;
  const finished = periods.length > 0 && options.length === 0;
  const saved = selections.find(s => s.weekStart === weekStart);
  const matches = allMatches.filter(m => m.weekStart === weekStart);
  const deadline = captainDeadline(matches, captainMinutes);
  const locked = now >= deadline;
  const unavailable = !hasFixtures ? 'Weekly picks need a published match schedule for this league.'
    : !fixtures ? 'Loading matches…' : fixtures.error ? 'Schedule unavailable. Refresh before making picks.'
    : !matches.length ? 'No matches scheduled for this week.' : '';
  const owned = (id: string) => team.players.some(player => player.id === id);
  const missing = new Set(selections.filter(s => !owned(s.captainId) || !owned(s.viceCaptainId)).map(s => s.weekStart));
  const justSaved = confirmed && request?.weekStart === weekStart;
  const submit = (payload: PickRequest) => { setRequest(payload); publish('save-picks', payload); };
  const squadKey = [weekStart, ...team.players.map(p => p.id)].join('/');

  return (
    <section className="booster-deck" id="weekly-picks" aria-labelledby="booster-title">
      <div className="booster-heading">
        <div>
          <span>{team.name}</span>
          <h2 id="booster-title">Weekly <em>picks</em></h2>
        </div>
        {options.length > 0 && <div className="booster-week">
          <BoosterPicker label="Choose a match week · IST" value={weekStart}
            onChoose={day => { setRequest(undefined); setWeek(day === currentWeek ? '' : day); }}
            choices={options.map(day => {
              const weekMatches = allMatches.filter(m => m.weekStart === day);
              const closed = now >= captainDeadline(weekMatches, captainMinutes);
              return {
                value: day,
                label: weekTitle(day, periods),
                hint: [
                  day === currentWeek && 'This week',
                  !weekMatches.length ? 'No matches' : closed ? 'Captains locked'
                    : missing.has(day) ? 'Update picks' : selections.some(s => s.weekStart === day) && 'Picks saved',
                  reserved.has(day) ? 'Card locked' : assigned.includes(day) && 'Choose a match',
                ].filter(Boolean).join(' · '),
              };
            })}>
            <CalendarDaysIcon aria-hidden="true" />
            <span className="booster-description">
              <small>{weekStart === currentWeek ? 'This week' : 'Match week'} · IST</small>
              <strong>{weekTitle(weekStart, periods)}</strong>
            </span>
          </BoosterPicker>
        </div>}
      </div>
      {finished ? <p>All scheduled weeks have ended.</p> : team.players.length === 0 ? <p>You need players in your squad to make weekly picks.</p> : (
        <>
          <CaptainPicks key={[squadKey, saved?.captainId, saved?.viceCaptainId, locked].join('/')}
            team={team} week={weekStart} matches={matches} unavailable={unavailable} submit={submit}
            schedule={schedule} locked={locked} deadline={deadline} weekLabel={weekTitle(weekStart, periods)}
            justSaved={justSaved && !!request?.captainId} />
          <SeasonPicks key={[squadKey, ...assigned, ...Object.values(boosterMatches)].join('/')}
            team={team} week={weekStart} matches={matches} unavailable={unavailable} submit={submit}
            schedule={schedule} league={league} now={now} minutes={boosterMinutes}
            justSaved={justSaved && !!request?.booster} savedMatch={request?.matchNumber} />
        </>
      )}
      <BoosterHistory weeks={periods} history={schedule.history} currentWeek={currentWeek} matches={fixtures?.matches} />
    </section>
  );
}

function franchise(player: Player) {
  return player.franchise?.trim().toUpperCase() ?? '';
}

function MatchSquad({ match, players }: { match: Fixture; players: Player[] }) {
  return (
    <>
      <h4>{fixtureTeamLabel(match.teamOne)} vs {fixtureTeamLabel(match.teamTwo)} · Your squad ({players.length})</h4>
      <div className="booster-preview-teams">
        {[match.teamOne, match.teamTwo].map(code => {
          const squad = players.filter(player => franchise(player) === code);
          return (
            <div key={code}>
              <strong>{fixtureTeamLabel(code)} · {squad.length}</strong>
              <p>{squad.map(player => player.name).join(', ') || 'No players'}</p>
            </div>
          );
        })}
      </div>
    </>
  );
}

const cardScope: Record<Booster, string> = {
  DOUBLE_POWER: 'All your players',
  INDIAN_WARRIOR: 'Only your Indian players',
  OVERSEAS_STARS: 'Only your overseas players',
};

function CardConfirmation({ card, match }: { card: Booster; match: Fixture }) {
  return (
    <div className="booster-review">
      <label className="booster-confirm">
        <span className="booster-check">
          <input type="checkbox" required />
          <CheckIcon aria-hidden="true" />
        </span>
        <span>
          <strong>Use {boosterNames[card]} for Match {match.matchNumber}</strong>
          <small>Once you save, you can’t change the match or reuse this card.</small>
        </span>
      </label>
      <details className="booster-example">
        <summary>How points double <ChevronDownIcon aria-hidden="true" /></summary>
        <p>{cardScope[card]} get double points in Match {match.matchNumber}. Here’s what happens with 10 base points.</p>
        <table aria-label="Example scores for 10 base points">
          <thead><tr><th scope="col">Role</th><th scope="col">Usual points</th><th scope="col">With card</th></tr></thead>
          <tbody>
            <tr><th scope="row">Captain</th><td>20</td><td>40</td></tr>
            <tr><th scope="row">Vice-captain</th><td>15</td><td>30</td></tr>
            <tr><th scope="row">Other player</th><td>10</td><td>20</td></tr>
          </tbody>
        </table>
      </details>
    </div>
  );
}

interface PickFormProps {
  team: TeamWithPlayers;
  week: string;
  schedule: Schedule;
  matches: Fixture[];
  unavailable: string;
  submit: (request: PickRequest) => void;
  justSaved: boolean;
}

function CaptainPicks({ team, week, schedule, matches, unavailable, submit, justSaved, locked, deadline, weekLabel }: PickFormProps & {
  locked: boolean;
  deadline: number;
  weekLabel: string;
}) {
  const saved = schedule.selections.find(s => s.weekStart === week);
  const owned = (id?: string) => team.players.find(p => p.id === id);
  const initialCaptain = owned(saved?.captainId)?.id ?? '';
  const initialVice = owned(saved?.viceCaptainId)?.id ?? '';
  const [captain, setCaptain] = useState(initialCaptain);
  const [vice, setVice] = useState(initialVice);
  const candidates = team.players.flatMap(player => {
    const rivals = opponents(matches, franchise(player)).map(fixtureTeamLabel);
    if (!rivals.length) return [];
    return [{ player, rivals }];
  });
  const changed = captain !== initialCaptain || vice !== initialVice;
  const disabled = locked || !!unavailable || candidates.length < 2;
  const selectable = (value: string) => candidates.some(({ player }) => player.id === value);
  const canSave = !disabled && changed && captain !== vice && selectable(captain) && selectable(vice);
  const warning = unavailable || (locked ? 'The deadline has passed. Captain and vice-captain picks are closed for this week.'
    : candidates.length < 2 ? 'You need two squad players with matches this week.'
    : saved && (!initialCaptain || !initialVice) ? 'Your squad changed. Choose a new pair for this week.' : '');

  return (
    <form className="booster-group" onSubmit={event => {
      event.preventDefault();
      if (canSave) submit({ weekStart: week, captainId: captain, viceCaptainId: vice });
    }}>
      <h3>Captain and vice-captain
        {matches.length > 0 && <small>{locked ? 'Closed' : 'Pick by'} {timeLabel(deadline)}</small>}
      </h3>
      <p>Pick two players from teams playing this week to earn captain and vice-captain bonus points.</p>
      {warning && <p className="booster-warning" role="status">{warning}</p>}
      <div className="booster-roles">
        {([
          { title: 'Captain', badge: 'C', multiplier: '2×', value: captain, choose: setCaptain, other: vice },
          { title: 'Vice-captain', badge: 'VC', multiplier: '1.5×', value: vice, choose: setVice, other: captain },
        ] as const).map(({ title, badge, multiplier, value, choose, other }) => (
          <BoosterPicker key={badge} label={'Choose a ' + title.toLowerCase()} value={value}
            disabled={disabled} onChoose={choose}
            choices={[
              ...candidates.map(({ player, rivals }) => ({
                value: player.id,
                label: (
                  <span className="pick-player">
                    <span>
                      {player.name}
                      <small>{[player.franchise, player.role].filter(Boolean).join(' · ')}</small>
                      {player.id === other && <small>Already your {badge === 'C' ? 'vice-captain' : 'captain'}</small>}
                    </span>
                    <span className="pick-opponents">
                      {rivals.length} {rivals.length === 1 ? 'match' : 'matches'}
                      <small>vs {rivals.join(', ')}</small>
                    </span>
                  </span>
                ),
                disabled: player.id === other,
              })),
              ...(value ? [{ value: '', label: 'Clear selection' }] : []),
            ]}>
            <span className="booster-symbol" aria-hidden="true">{badge}</span>
            <span className="booster-description">
              <strong>{title} <b>{multiplier}</b></strong>
              <span>{owned(value)?.name ?? 'Not selected'}</span>
              {value && !selectable(value) && !unavailable && <small>No match this week</small>}
            </span>
          </BoosterPicker>
        ))}
      </div>
      {changed && !disabled ? (
        <div className="booster-save">
          {!canSave && <p>Choose two different players who have matches scheduled this week.</p>}
          <button type="submit" disabled={!canSave}>Save weekly picks</button>
        </div>
      ) : justSaved && (
        <div className="booster-save" role="status">
          <span><CheckCircleIcon aria-hidden="true" />Saved for {weekLabel}</span>
        </div>
      )}
    </form>
  );
}

function SeasonPicks({ team, week, schedule, matches, unavailable, submit, justSaved, league, now, minutes, savedMatch }: PickFormProps & {
  league: League;
  now: number;
  minutes: number;
  savedMatch?: number;
}) {
  const [special, setSpecial] = useState<Booster>();
  const [matchId, setMatchId] = useState('');
  const options = matches.map(match => {
    const players = team.players.filter(p => [match.teamOne, match.teamTwo].includes(franchise(p)));
    const deadline = lockTime(match, minutes);
    const reason = !players.length ? 'No players in your squad' : now >= deadline ? 'Deadline passed' : '';
    return { match, players, deadline, reason };
  });
  const selected = options.find(option => String(option.match.matchNumber) === matchId);
  const target = selected && !selected.reason ? selected.match : undefined;

  return (
    <form className="booster-group" onSubmit={event => {
      event.preventDefault();
      if (special && target) submit({ weekStart: week, booster: special, matchNumber: target.matchNumber });
    }}>
      <BoosterDeck weeks={schedule.boosterWeeks} matches={schedule.boosterMatches} week={week} currentWeek={schedule.currentWeek}
        unavailable={unavailable} selected={special} onSelect={card => { setSpecial(card); setMatchId(''); }} />
      {special ? (
        <div className="booster-controls">
          <BoosterPicker label="Choose one match from this week" value={target ? matchId : ''}
            disabled={!matches.length} onChoose={setMatchId}
            choices={options.map(({ match, players, reason, deadline }) => {
              const count = players.length + (players.length === 1 ? ' player in your squad' : ' players in your squad');
              return {
                value: String(match.matchNumber),
                label: <span className="fixture-row"><FixtureDetails league={league} match={match} /></span>,
                hint: players.length === 0 ? count
                  : count + ' · ' + (now >= deadline ? 'Deadline passed' : 'Use by ' + timeLabel(deadline)),
                disabled: !!reason,
                preview: <MatchSquad match={match} players={players} />,
              };
            })}>
            <span className="booster-symbol"><CalendarDaysIcon aria-hidden="true" /></span>
            <span className="booster-description">
              <small>{boosterNames[special]} · One match only</small>
              <strong>{target ? fixtureLabel(target) : 'Choose one match from this week'}</strong>
              {target && <span>{kickoffLabel(target)} · Use by {timeLabel(lockTime(target, minutes))}</span>}
            </span>
          </BoosterPicker>
          {selected?.reason && options.some(option => !option.reason) && <p className="booster-warning" role="status">{selected.reason} for Match {matchId}.</p>}
          {matches.length > 0 && options.every(option => option.reason) && (
            <p className="booster-warning" role="status">
              {options.every(option => now >= option.deadline)
                ? 'The booster deadlines have passed for this week. Choose a future week.'
                : 'Your squad has no players in the matches still open this week.'}
            </p>
          )}
          {target && (
            <>
              <CardConfirmation key={[special, target.matchNumber, target.startsAt, target.teamOne, target.teamTwo].join('/')}
                card={special} match={target} />
              <div className="booster-save">
                <button type="submit">Save & lock card</button>
              </div>
            </>
          )}
        </div>
      ) : justSaved && (
        <div className="booster-save" role="status">
          <span><CheckCircleIcon aria-hidden="true" />Booster locked to Match {savedMatch}</span>
        </div>
      )}
    </form>
  );
}
