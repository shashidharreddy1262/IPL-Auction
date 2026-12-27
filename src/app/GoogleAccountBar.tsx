import { useEffect, useRef } from 'react';
import { useGoogleSession } from './googleSession';
import './GoogleAccountBar.css';

function GoogleButton({ wide }: { wide: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = container.current;
    if (!target) return;
    let width = 0;
    const render = () => {
      const available = Math.min(target.clientWidth, 400);
      if (!available || available === width || (!wide && width)) return;
      width = available;
      target.replaceChildren();
      window.google?.accounts.id.renderButton(target, {
        theme: 'filled_blue', size: 'large', type: 'standard',
        ...(wide
          ? { text: 'continue_with', shape: 'rectangular', logo_alignment: 'center', width: String(width) }
          : { text: 'signin_with', shape: 'pill' }),
      });
    };
    const observer = new ResizeObserver(render);
    observer.observe(target);
    return () => {
      observer.disconnect();
      target.replaceChildren();
    };
  }, [wide]);
  return <div className="google-button" ref={container} />;
}

export function GoogleSignIn({ wide = false }: { wide?: boolean }) {
  const { ready, signingIn, error } = useGoogleSession();
  return (
    <div className="account-bar" aria-busy={signingIn}>
      {signingIn ? <span role="status">Signing you in…</span> : ready ? <GoogleButton wide={wide} />
        : !error && <span role="status">Loading Google Sign-In…</span>}
      {error && <p role="alert">{error} <button type="button" onClick={() => window.location.reload()}>Reload</button></p>}
      {!wide && !error && <small>Use the same Google account to return on any device.</small>}
    </div>
  );
}

export default function GoogleAccountBar() {
  const { profile, error, logout } = useGoogleSession();
  if (!profile?.sessionKey) return <GoogleSignIn />;

  return (
    <div className="account-bar">
      <div className="account-identity"><span>{profile.email}</span>
        <button type="button" onClick={logout}>Sign out</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
