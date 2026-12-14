import { z } from 'zod';
import { env } from '../config/env';
import { consumePkceSession, createPkceSession } from './pkce';
import { StoredTokens, tokenStore } from './tokenStore';

export const SPOTIFY_SCOPES = [
  'user-read-private',
  'user-top-read',
  'user-read-recently-played',
  'playlist-modify-private',
  'playlist-read-private',
] as const;

const SPOTIFY_ACCOUNTS_BASE = 'https://accounts.spotify.com';
const SPOTIFY_APPS_URL = 'https://www.spotify.com/account/apps/';

const tokenResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.string(),
  scope: z.string().optional(),
  expires_in: z.number(),
  refresh_token: z.string().optional(),
});

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: 'ACCESS_DENIED' | 'INVALID_GRANT' | 'TOKEN_EXCHANGE_FAILED' | 'NO_SESSION'
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

let inMemoryRefreshPromise: Promise<StoredTokens> | null = null;

async function withCrossTabLock<T>(lockName: string, fn: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request(lockName, async () => fn());
  }
  return fn();
}

export async function startLogin(): Promise<void> {
  const { challenge, state } = await createPkceSession();

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: env.VITE_SPOTIFY_CLIENT_ID,
    scope: SPOTIFY_SCOPES.join(' '),
    redirect_uri: env.VITE_REDIRECT_URI,
    state,
    code_challenge_method: 'S256',
    code_challenge: challenge,
  });

  window.location.assign(`${SPOTIFY_ACCOUNTS_BASE}/authorize?${params.toString()}`);
}

export async function handleCallback(searchParams: URLSearchParams): Promise<StoredTokens> {
  const error = searchParams.get('error');
  if (error) {
    throw new AuthError(
      error === 'access_denied'
        ? 'Cancelaste la autorización en Spotify.'
        : `Spotify rechazó la autorización (${error}).`,
      'ACCESS_DENIED'
    );
  }

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const verifier = consumePkceSession(state);

  if (!code) {
    throw new AuthError('No se recibió el código de autorización.', 'TOKEN_EXCHANGE_FAILED');
  }

  const body = new URLSearchParams({
    client_id: env.VITE_SPOTIFY_CLIENT_ID,
    grant_type: 'authorization_code',
    code,
    redirect_uri: env.VITE_REDIRECT_URI,
    code_verifier: verifier,
  });

  const response = await fetch(`${SPOTIFY_ACCOUNTS_BASE}/api/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new AuthError('No se pudo intercambiar el código por tokens.', 'TOKEN_EXCHANGE_FAILED');
  }

  const rawJson = await response.json();
  const parsed = tokenResponseSchema.parse(rawJson);

  if (!parsed.refresh_token) {
    throw new AuthError('Spotify no devolvió refresh_token.', 'TOKEN_EXCHANGE_FAILED');
  }

  const now = Date.now();
  const stored: StoredTokens = {
    accessToken: parsed.access_token,
    refreshToken: parsed.refresh_token,
    expiresAt: now + parsed.expires_in * 1000,
    authorizedAt: now,
  };

  tokenStore.set(stored);
  return stored;
}

export async function refreshAccessToken(forceRefresh = false): Promise<StoredTokens> {
  if (inMemoryRefreshPromise) {
    return inMemoryRefreshPromise;
  }

  inMemoryRefreshPromise = withCrossTabLock('vibedeck_spotify_token_refresh', async () => {
    const current = tokenStore.get();
    if (!current) {
      throw new AuthError('No hay sesión activa.', 'NO_SESSION');
    }

    if (!forceRefresh && !tokenStore.isExpired(current)) {
      return current;
    }

    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: current.refreshToken,
      client_id: env.VITE_SPOTIFY_CLIENT_ID,
    });

    const response = await fetch(`${SPOTIFY_ACCOUNTS_BASE}/api/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!response.ok) {
      let errorCode = '';
      try {
        const errBody = await response.json();
        errorCode = errBody?.error ?? '';
      } catch {
        // Ignorar fallo al parsear cuerpo de error
      }

      if (errorCode === 'invalid_grant' || response.status === 400) {
        tokenStore.clear();
        throw new AuthError(
          'Tu sesión expiró o fue revocada. Iniciá sesión nuevamente.',
          'INVALID_GRANT'
        );
      }

      throw new AuthError('Error temporal al renovar el token.', 'TOKEN_EXCHANGE_FAILED');
    }

    const parsed = tokenResponseSchema.parse(await response.json());
    const updated: StoredTokens = {
      accessToken: parsed.access_token,
      refreshToken: parsed.refresh_token ?? current.refreshToken,
      expiresAt: Date.now() + parsed.expires_in * 1000,
      authorizedAt: current.authorizedAt,
    };

    tokenStore.set(updated);
    return updated;
  }).finally(() => {
    inMemoryRefreshPromise = null;
  });

  return inMemoryRefreshPromise;
}

export async function getValidAccessToken(): Promise<string> {
  const current = tokenStore.get();
  if (!current) {
    throw new AuthError('No hay sesión activa.', 'NO_SESSION');
  }
  if (tokenStore.isExpired(current)) {
    const refreshed = await refreshAccessToken(false);
    return refreshed.accessToken;
  }
  return current.accessToken;
}

export function clearLocalSession(): void {
  tokenStore.clear();
  sessionStorage.clear();
}

export function unlinkAccount(): void {
  clearLocalSession();
  localStorage.removeItem('vd_theme');
  window.location.assign(SPOTIFY_APPS_URL);
}
