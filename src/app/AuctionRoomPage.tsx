import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import AuctionDashboard from './AuctionDashboard';
import { useGoogleSession } from './googleSession';
import type { RoomRole } from './roomAccess';

function RoomEntry({ room, role, name }: { room: string; role: RoomRole; name: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [email] = useState<string | undefined>(() => location.state?.leaderboardEmail);
  const [error, setError] = useState('');
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    if (location.state?.leaderboardEmail) {
      navigate(location.pathname, { replace: true, state: { name, role } });
    }
  }, [location, navigate, name, role]);

  const onJoinFailed = useCallback((reason: string, code?: string) => {
    setEnded(code === 'ENDED');
    setError(reason);
  }, []);

  if (!error) {
    return <AuctionDashboard roomId={room} role={role} userName={name} email={email} onJoinFailed={onJoinFailed} />;
  }

  return (
    <main className="entry-page">
      <section className="entry-card entry-failed">
        <h1>{ended ? 'Auction ended' : 'Unable to join room'}</h1>
        <p role="alert">{error}</p>
        <Link className="entry-back" to={'/auction?room=' + room}>Back to room setup</Link>
        {ended ? <Link className="entry-submit" to={'/leaderboard/' + room}>View leaderboard</Link>
          : <button className="entry-submit" onClick={() => setError('')}>Try again</button>}
      </section>
    </main>
  );
}

export default function AuctionRoomPage() {
  const room = useParams().roomId?.toLowerCase();
  const { state } = useLocation();
  const { profile } = useGoogleSession();
  if (!room || !/^[a-z0-9_-]+$/.test(room)) return <Link to="/">Invalid room. Go home</Link>;
  const membership = profile?.rooms.find(r => r.roomCode === room);
  const name = membership?.displayName ?? state?.name;
  if (!profile?.sessionKey || !name) return <Navigate replace to={'/auction?room=' + room} />;
  const role = membership?.role ?? (state?.role === 'AUCTIONEER' ? 'AUCTIONEER' : 'PARTICIPANT');
  return <RoomEntry key={JSON.stringify([room, role, name, profile.email])} room={room} role={role} name={name} />;
}
