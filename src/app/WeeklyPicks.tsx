import { useEffect, useEffectEvent, useState } from 'react';
import { CalendarDaysIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import type { League } from './leagues';
import { fixtureLabel, fixtureTeamLabel, kickoffLabel, useFixtures, type Fixture } from './useFixtures';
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

function upcomingWeeks(first: string) {
  const day = new Date(first);
  return Array.from({ length: 52 }, () => {
    const date = day.toISOString().slice(0, 10);
    day.setUTCDate(day.getUTCDate() + 7);
    return date;
  });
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
  if (!schedule || !team) return <p role="status">Loading booster cards…</p>;

  if (!schedule.boosterWeeks || !schedule.boosterMatches) return <p role="alert">Booster cards require the updated auction server.</p>;
  const { currentWeek, selections, boosterWeeks, boosterMatches } = schedule;
  const matchWeeks = new Set(fixtures?.matches.map(match => match.weekStart).filter(day => day >= currentWeek));
  const assigned = Object.values(boosterWeeks);
  const reserved = new Set((Object.keys(boosterMatches) as Booster[]).map(card => boosterWeeks[card]));
  const periods = schedule.weeks ?? [];
  const options = periods.length ? periods.filter(w => w.start >= currentWeek).map(w => w.start) : [...new Set([
    ...(matchWeeks.size ? [currentWeek, ...matchWeeks] : upcomingWeeks(currentWeek)), ...selections.map(s => s.weekStart), ...assigned, ...(week ? [week] : []),
  ])].filter(day => day >= currentWeek).sort();
  const weekStart = options.includes(week) ? week : options[0] ?? currentWeek;
  const finished = periods.length > 0 && options.length === 0;
  const saved = selections.find(s => s.weekStart === weekStart);
  const available = fixtures?.matches.filter(m => m.weekStart === weekStart && Date.parse(m.startsAt) > fixtures.now) ?? [];
  const unavailable = !hasFixtures ? 'Season boosters need a published match schedule for this league.'
    : !fixtures ? 'Loading matches…' : fixtures.error ? 'Schedule unavailable. Refresh before locking a card.'
    : !available.length ? 'No upcoming matches this week. Choose a week marked “Matches”.' : '';
  const owned = (id: string) => team.players.some(player => player.id === id);
  const missing = new Set(selections.filter(s => !owned(s.captainId) || !owned(s.viceCaptainId)).map(s => s.weekStart));

  return (
    <section className="booster-deck" id="weekly-picks" aria-labelledby="booster-title">
      <div className="booster-heading">
        <div>
          <span>{team.name}</span>
          <h2 id="booster-title">Booster <em>cards</em></h2>
        </div>
        {!finished && <div className="booster-week">
          <BoosterPicker label="Choose a match week · IST" value={weekStart}
            onChoose={day => { setRequest(undefined); setWeek(day === currentWeek ? '' : day); }}
            choices={options.map(day => ({
              value: day,
              label: weekTitle(day, periods),
              hint: [
                day === currentWeek && 'This week',
                fixtures?.matches.some(m => m.weekStart === day && Date.parse(m.startsAt) > fixtures.now) && 'Matches',
                missing.has(day) ? 'Update picks' : selections.some(s => s.weekStart === day) && 'Saved',
                reserved.has(day) ? 'Card locked' : assigned.includes(day) && 'Choose a match',
              ].filter(Boolean).join(' · '),
            }))}>
            <CalendarDaysIcon aria-hidden="true" />
            <span className="booster-description">
              <small>{weekStart === currentWeek ? 'This week' : 'Match week'} · IST</small>
              <strong>{weekTitle(weekStart, periods)}</strong>
            </span>
          </BoosterPicker>
        </div>}
      </div>
      {missing.size > 0 && <p className="booster-warning">Your squad changed. Review the weeks marked “Update picks”.</p>}
      {finished ? <p>All scheduled weeks have ended.</p> : team.players.length === 0 ? <p>You need players in your squad to use booster cards.</p> :
        <WeekForm key={[weekStart, saved?.captainId, saved?.viceCaptainId, ...assigned, ...Object.values(boosterMatches), ...team.players.map(p => p.id)].join('/')}
          league={league} team={team} week={weekStart} schedule={schedule}
          submit={payload => { setRequest(payload); publish('save-picks', payload); }}
          justSaved={confirmed && request?.weekStart === weekStart}
          savedMatch={request?.matchNumber}
          available={available} unavailable={unavailable} hasFixtures={hasFixtures} />}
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

function WeekForm({ league, team, week, schedule, submit, justSaved, savedMatch, available, unavailable, hasFixtures }: {
  league: League;
  team: TeamWithPlayers;
  week: string;
  schedule: Schedule;
  submit: (request: PickRequest) => void;
  justSaved: boolean;
  savedMatch?: number;
  available: Fixture[];
  unavailable: string;
  hasFixtures: boolean;
}) {
  const { selections, boosterWeeks, currentWeek } = schedule;
  const saved = selections.find(s => s.weekStart === week);
  const owned = (id?: string) => team.players.find(p => p.id === id);
  const [captain, setCaptain] = useState(team.players.length < 2 ? '' : owned(saved?.captainId)?.id ?? '');
  const [vice, setVice] = useState(team.players.length < 2 ? '' : owned(saved?.viceCaptainId)?.id ?? '');
  const [special, setSpecial] = useState<Booster>();
  const [matchId, setMatchId] = useState('');
  const target = available.find(m => String(m.matchNumber) === matchId);
  const weekTeams = new Set(available.flatMap(match => [match.teamOne, match.teamTwo]));
  const weeklyPlayers = hasFixtures ? team.players.filter(player => weekTeams.has(franchise(player))) : team.players;
  const inMatch = (match: Fixture) => weeklyPlayers.filter(player =>
    [match.teamOne, match.teamTwo].includes(franchise(player)));
  const candidates = target ? inMatch(target) : weeklyPlayers;
  const locked = schedule.history?.find(row => row.weekStart === week && row.matchNumber != null);
  const changed = team.players.length >= 2 &&
    (captain !== (owned(saved?.captainId)?.id ?? '') || vice !== (owned(saved?.viceCaptainId)?.id ?? ''));
  const validPair = !!captain && !!vice && captain !== vice;
  const validChanges = validPair && weeklyPlayers.some(p => p.id === captain) && weeklyPlayers.some(p => p.id === vice);
  const canSave = special ? !!target && ((!changed && validPair) || validChanges || (!captain && !vice))
    : changed && validChanges;

  return (
    <form onSubmit={event => {
      event.preventDefault();
      if (!canSave) return;
      submit({
        weekStart: week,
        ...(validPair && changed ? { captainId: captain, viceCaptainId: vice } : {}),
        booster: special,
        matchNumber: special ? target?.matchNumber : undefined,
      });
    }}>
      <div className="booster-group">
        <h3>Weekly picks <small>Every week</small></h3>
        <p>{team.players.length < 2 ? 'You need two players to choose captains.'
          : hasFixtures && !available.length ? unavailable
          : weeklyPlayers.length < 2 ? 'Fewer than two players in your squad have a match left this week.'
          : target ? 'Showing ' + candidates.length + ' players from ' + target.teamOne + ' and ' + target.teamTwo
            + '. Deselect the booster to see all weekly choices.'
          : hasFixtures ? 'Choose two players from teams with an upcoming match this week.'
          : 'Select each card to pick two different players from your squad.'}</p>
        <div className="booster-roles">
          {([
            { title: 'Captain', badge: 'C', multiplier: '2×', value: captain, choose: setCaptain, other: vice },
            { title: 'Vice-captain', badge: 'VC', multiplier: '1.5×', value: vice, choose: setVice, other: captain },
          ] as const).map(({ title, badge, multiplier, value, choose, other }) => (
            <BoosterPicker key={badge} label={'Choose a ' + title.toLowerCase()} value={value}
              disabled={weeklyPlayers.length < 2 || !candidates.length} onChoose={choose}
              choices={[
                ...candidates.map(player => ({
                  value: player.id,
                  label: player.name,
                  hint: player.id === other ? 'Already your ' + (badge === 'C' ? 'vice-captain' : 'captain') : [player.franchise, player.role].filter(Boolean).join(' · '),
                  disabled: player.id === other,
                })),
                ...(value ? [{ value: '', label: 'Clear selection' }] : []),
              ]}>
              <span className="booster-symbol" aria-hidden="true">{badge}</span>
              <span className="booster-description">
                <strong>{title} <b>{multiplier}</b></strong>
                <span>{owned(value)?.name ?? 'Not selected'}</span>
                {value && !candidates.some(player => player.id === value) && (
                  <small>{target ? 'Outside this match' : 'No upcoming match this week'}</small>
                )}
              </span>
            </BoosterPicker>
          ))}
        </div>
      </div>
      <BoosterDeck weeks={boosterWeeks} matches={schedule.boosterMatches} week={week} currentWeek={currentWeek}
        unavailable={unavailable} selected={special} onSelect={card => { setSpecial(card); setMatchId(''); }} />
      {(changed || special) ? (
        <div className="booster-controls">
          {special && (
            <BoosterPicker label="Choose one match from this week" value={target ? matchId : ''}
              disabled={!available.length} onChoose={setMatchId}
              choices={available.map(match => {
                const players = inMatch(match);
                return {
                  value: String(match.matchNumber),
                  label: <span className="fixture-row"><FixtureDetails league={league} match={match} /></span>,
                  hint: players.length + (players.length === 1 ? ' player in your squad' : ' players in your squad'),
                  preview: <MatchSquad match={match} players={players} />,
                };
              })}>
              <span className="booster-symbol"><CalendarDaysIcon aria-hidden="true" /></span>
              <span className="booster-description">
                <small>{boosterNames[special]} · One match only</small>
                <strong>{target ? fixtureLabel(target) : 'Choose one match from this week'}</strong>
                {target && <span>{kickoffLabel(target)}</span>}
              </span>
            </BoosterPicker>
          )}
          {(special || locked) && <p>For the boosted match only, eligible captains earn 4×, vice-captains 3× and other eligible players 2×.</p>}
          {special && target && <label key={[special, target.matchNumber, target.startsAt, target.teamOne, target.teamTwo].join('/')} className="booster-confirm">
            <input type="checkbox" required />
            <span>Lock <strong>{boosterNames[special]}</strong> for {fixtureLabel(target)} on {kickoffLabel(target)}. I can’t move or reuse this card.</span>
          </label>}
          <div className="booster-save">
            <p>{special && !target ? 'Choose one match or deselect the card.'
              : !canSave ? 'Choose two different players with upcoming matches this week.'
              : special ? 'Weekly picks still apply to the rest of the week.' : 'Changes apply to matches that start after you save.'}</p>
            <button type="submit" disabled={!canSave}>{special ? 'Save & lock card' : 'Save weekly picks'}</button>
          </div>
        </div>
      ) : justSaved && (
        <div className="booster-controls booster-save" role="status">
          <span><CheckCircleIcon aria-hidden="true" />{savedMatch ? 'Saved · Booster locked to match ' + savedMatch : 'Saved for ' + weekTitle(week, schedule.weeks)}</span>
        </div>
      )}
    </form>
  );
}
