import { useCallback, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import AuctionDashboard from './AuctionDashboard';
import { lastName, savedCode, type RoomRole } from './roomAccess';

function RoomEntry({ room, role, initialName }: { room: string; role: RoomRole; initialName: string }) {
  const auctioneer = role === 'AUCTIONEER';
  const [name, setName] = useState(initialName || lastName(room, role));
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(Boolean(initialName && (!auctioneer || savedCode(room, role, initialName))));
  const access = code.trim() || savedCode(room, role, name);

  const onJoinFailed = useCallback((reason: string) => {
    setError(reason);
    setJoining(false);
  }, []);

  if (joining) {
    return (
      <AuctionDashboard
        roomId={room}
        role={role}
        userName={name.trim()}
        initialCode={access}
        onJoinFailed={onJoinFailed}
      />
    );
  }

  return (
    <div className="app-root">
      <div className="room-modal-backdrop">
        <form className="room-modal" onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() && (!auctioneer || access)) setJoining(true);
        }}>
          <div className="room-modal-header"><h2>{auctioneer ? 'Rejoin as auctioneer' : 'Join a team'} · {room}</h2></div>
          <div className="room-modal-body">
            {error && <p className="room-modal-error" role="alert">{error}</p>}
            <label className="landing-label">
              {auctioneer ? 'Auctioneer name' : 'Team name'}
              <input className="landing-input" value={name} maxLength={100} required
                onChange={event => { setName(event.target.value); setCode(''); }} />
            </label>
            <label className="landing-label">
              Private rejoin code
              <input type="password" className="landing-input" autoComplete="off" value={code}
                placeholder={savedCode(room, role, name) ? 'Using saved code' : auctioneer ? 'Required' : 'Leave blank for a new team'}
                onChange={event => setCode(event.target.value)} />
            </label>
            <p className="landing-subtitle">
              {auctioneer ? 'Use the private code from the browser that created the room.'
                : 'Existing teams can rejoin even when all ten places are taken. Lost your code? Ask the auctioneer for a replacement.'}
            </p>
          </div>
          <div className="room-modal-actions">
            <Link className="room-btn room-btn--secondary" to="/">Home</Link>
            <button type="submit" className="room-btn room-btn--primary" disabled={!name.trim() || (auctioneer && !access)}>
              Enter room
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AuctionRoomPage() {
  const { roomId } = useParams();
  const [params] = useSearchParams();
  if (!roomId || !/^[a-z0-9_-]+$/i.test(roomId)) return <Link to="/">Invalid room. Go home</Link>;
  const role = params.get('role')?.toLowerCase() === 'auctioneer' ? 'AUCTIONEER' : 'PARTICIPANT';
  const name = params.get('name')?.trim() || '';
  return <RoomEntry key={JSON.stringify([roomId, role, name])} room={roomId.toLowerCase()} role={role} initialName={name} />;
}
