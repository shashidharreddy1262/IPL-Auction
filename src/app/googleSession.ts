import type { League } from './leagues';
import { createContext, useContext } from 'react';
import type { RoomRole } from './roomAccess';
import { buildApiUrl } from '../config/api';

export interface Membership {
  league: League;
  roomCode: string;
  role: RoomRole;
  displayName: string;
  status: string;
}

export interface Profile {
  clientId: string;
  nonce: string | null;
  email: string | null;
  sessionKey: string | null;
  rooms: Membership[];
}

export const SessionContext = createContext<{
  profile: Profile | null;
  ready: boolean;
  signingIn: boolean;
  error: string;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}>({ profile: null, ready: false, signingIn: false, error: '', refresh: async () => {}, logout: async () => {} });

export const useGoogleSession = () => useContext(SessionContext);

export async function authRequest(path: string, options?: RequestInit): Promise<Profile | null> {
  const response = await fetch(buildApiUrl('/api/auth/' + path), {
    credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(10000), ...options,
  });
  if (!response.ok) throw new Error('Sign-in unavailable.');
  return response.status === 204 ? null : response.json();
}

interface GoogleIdentity {
  initialize: (config: {
    client_id: string;
    nonce: string;
    callback: (response: { credential: string }) => void;
  }) => void;
  renderButton: (element: HTMLElement, options: object) => void;
  disableAutoSelect: () => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

let library: Promise<void> | undefined;
export function loadGoogle() {
  if (!library) {
    library = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Could not load Google Sign-In.'));
      document.head.append(script);
    });
  }
  return library;
}
