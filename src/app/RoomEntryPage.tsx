import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRightIcon, MinusIcon, PlusIcon, PlusCircleIcon, UserGroupIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { buildApiUrl } from '../config/api';
import { useGoogleSession } from './googleSession';
import AuctionHeader, { MyRooms } from './AuctionHeader';
import LeaderboardEmailField from './LeaderboardEmailField';
import { roomPath } from './roomAccess';
import './RoomEntryPage.css';

function RoomSetting({ name, label, initial, purse = false }: {
  name: string; label: string; initial: number; purse?: boolean;
}) {
  const [value, setValue] = useState(String(initial));
  const minimum = purse ? 0.01 : 1;
  function adjust(delta: number) {
    const next = Math.max(minimum, Number(value) + delta);
    setValue(String(Math.round(next * 100) / 100));
  }
  return (
    <div className="room-setting">
      <label htmlFor={name}>{label}</label>
      <div>
        <button type="button" aria-label={'Decrease ' + label} disabled={Number(value) <= minimum}
          onClick={() => adjust(-1)}><MinusIcon aria-hidden="true" /></button>
        <input id={name} type="number" min={minimum} step={purse ? '0.01' : '1'} name={name} required
          value={value} onChange={event => setValue(event.target.value)} />
        <button type="button" aria-label={'Increase ' + label} onClick={() => adjust(1)}><PlusIcon aria-hidden="true" /></button>
      </div>
    </div>
  );
}

const modes = [
  { create: true, label: 'Create room', description: 'Host as auctioneer', Icon: PlusCircleIcon },
  { create: false, label: 'Join room', description: 'Play as a team owner', Icon: UserGroupIcon },
];

export default function RoomEntryPage() {
  const [params] = useSearchParams();
  const invite = params.get('room')?.trim().toLowerCase() ?? '';
  const [creating, setCreating] = useState(!invite);
  const [roomId, setRoomId] = useState(invite);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { profile, refresh } = useGoogleSession();
  const key = profile?.sessionKey;
  const returning = !creating && profile?.rooms.find(r => r.roomCode === roomId.trim().toLowerCase());

  useEffect(() => {
    if (!key) return;
    const sync = () => { void refresh(); };
    sync();
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, [key, refresh]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !key) return;
    setError('');
    if (returning) {
      navigate(roomPath(returning));
      return;
    }
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? '').trim();
    const name = field('name');
    if (!name) return setError('Enter your name.');
    const email = field('email') || undefined;
    if (!creating) {
      const room = field('room').toLowerCase();
      if (!/^[a-z0-9_-]+$/.test(room)) return setError('Check the room ID and try again.');
      navigate('/room/' + room, { state: { name, role: 'PARTICIPANT', leaderboardEmail: email } });
      return;
    }
    const minPlayersPerTeam = Number(field('minimum'));
    const maxPlayersPerTeam = Number(field('maximum'));
    if (minPlayersPerTeam > maxPlayersPerTeam) return setError('Minimum players cannot exceed maximum players.');
    setBusy(true);
    try {
      const response = await fetch(buildApiUrl('/api/auth/rooms'), {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Auction-Session': key },
        body: JSON.stringify({
          auctioneerName: name, auctioneerEmail: email, minPlayersPerTeam, maxPlayersPerTeam,
          budgetCrPerTeam: Number(field('budget')),
        }),
      });
      if (!response.ok) {
        return setError(response.status === 400 || response.status === 401
          ? await response.text() : 'Could not create the room. Please retry.');
      }
      const id = (await response.text()).trim().toLowerCase();
      if (!/^[a-z0-9_-]+$/.test(id)) return setError('The server did not return a room ID.');
      navigate('/room/' + id, { state: { name, role: 'AUCTIONEER' } });
    } catch {
      setError('Could not connect. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  const action = creating ? 'Create room'
    : returning && returning.status === 'ENDED' ? 'View results'
    : returning && returning.role === 'AUCTIONEER' ? 'Resume room' : 'Join room';

  return (
    <main className="entry-page">
      <div className="entry-shell">
        <AuctionHeader />
        <section className="entry-intro">
          <span>IPL Fantasy Auction</span>
          <h1>Auction room</h1>
          <p>{key ? 'Host an auction or join your friends with a room ID.' : 'Set up your room or enter an invite. Sign in with Google to play.'}</p>
        </section>
        <div className="entry-tabs" role="group" aria-label="How to play">
          {modes.map(({ create, label, description, Icon }) => (
            <button key={label} type="button" disabled={busy} aria-pressed={creating === create}
              onClick={() => {
                if (create !== creating) { setCreating(create); setRoomId(invite); setError(''); }
              }}>
              <Icon aria-hidden="true" />
              <span>{label}<small>{description}</small></span>
              {creating === create && <CheckCircleIcon className="entry-check" aria-hidden="true" />}
            </button>
          ))}
        </div>
        <form className="entry-card" key={String(creating)} onSubmit={submit} autoComplete="off" onChange={() => setError('')}>
          <div className="entry-names">
            {!creating && (
              <label>Room ID
                <input name="room" value={roomId} onChange={e => setRoomId(e.target.value)}
                  required placeholder="Enter the shared room ID" />
              </label>
            )}
            {returning ? (
              <div className="entry-membership">
                {returning.role === 'AUCTIONEER' ? 'Auctioneer' : 'Your team'}<strong>{returning.displayName}</strong>
              </div>
            ) : (
              <label>{creating ? 'Auctioneer name' : 'Team name'}
                <input name="name" required maxLength={100} placeholder={creating ? 'Your display name' : 'Choose a team name'} />
              </label>
            )}
          </div>
          {creating && (
            <div className="room-settings" role="group" aria-label="Team settings">
              <RoomSetting label="Minimum players" initial={20} name="minimum" />
              <RoomSetting label="Maximum players" initial={25} name="maximum" />
              <RoomSetting label="Purse per team (₹ Cr)" initial={120} name="budget" purse />
            </div>
          )}
          {error && <p className="entry-error" role="alert">{error}</p>}
          <div className="entry-actions">
            {!returning && profile?.email && <LeaderboardEmailField email={profile.email} />}
            {!key && <p>Sign in above to {creating ? 'create your room' : 'join the auction'}.</p>}
            <button className="entry-submit" type="submit" disabled={!key || busy}>
              {busy ? 'Creating room…' : action}<ArrowRightIcon aria-hidden="true" />
            </button>
          </div>
        </form>
        {key && <MyRooms />}
      </div>
    </main>
  );
}
