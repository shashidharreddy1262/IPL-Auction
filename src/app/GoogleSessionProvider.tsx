import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { authRequest, loadGoogle, SessionContext, type Profile } from './googleSession';

export default function GoogleSessionProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [checking, setChecking] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setProfile(await authRequest('session'));
    } catch {
      setError('Could not refresh your account. Reload to retry.');
    }
  }, []);

  // Strict Mode can mount effects twice. The nonce must come from the request that sets the session cookie.
  const initialSession = useRef<Promise<Profile | null> | null>(null);
  useEffect(() => {
    let active = true;
    initialSession.current ??= authRequest('session', { signal: AbortSignal.timeout(5000) });
    initialSession.current
      .then(result => {
        if (!active) return;
        setProfile(result);
        if (!result) setError('Google Sign-In is not configured for this server.');
      })
      .catch(() => {
        if (active) setError('Google Sign-In is unavailable. Reload to try again.');
      })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  const clientId = profile?.clientId;
  const nonce = profile?.nonce;
  useEffect(() => {
    if (!clientId || !nonce) return;
    let active = true;
    loadGoogle().then(() => {
      if (!active) return;
      window.google!.accounts.id.initialize({
        client_id: clientId, nonce,
        callback: async ({ credential }) => {
          if (!active) return;
          setSigningIn(true);
          setError('');
          try {
            const result = await authRequest('google', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential }),
            });
            if (!active) return;
            if (!result?.sessionKey) throw new Error();
            setProfile(result);
            setError('');
            setReady(false);
          } catch {
            if (active) setError('Google could not verify this account. Please try again.');
          } finally {
            if (active) setSigningIn(false);
          }
        },
      });
      setReady(true);
    }).catch(() => { if (active) setError('Google Sign-In could not load. Reload to try again.'); });
    return () => { active = false; };
  }, [clientId, nonce]);

  async function logout() {
    if (!profile?.sessionKey) return;
    try {
      await authRequest('logout', { method: 'POST', headers: { 'X-Auction-Session': profile.sessionKey } });
      window.google?.accounts.id.disableAutoSelect();
      window.location.reload();
    } catch {
      setError('Could not sign out. Reload and try again.');
    }
  }

  if (checking) return <div className="app-root"><p role="status">Opening auction…</p></div>;
  return <SessionContext.Provider value={{ profile, refresh, ready, signingIn, error, logout }}>{children}</SessionContext.Provider>;
}
