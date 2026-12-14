import { beforeEach, describe, expect, it, vi } from 'vitest';
import { consumePkceSession, createPkceSession } from '../../src/auth/pkce';
import { AuthError, refreshAccessToken } from '../../src/auth/authService';
import { tokenStore } from '../../src/auth/tokenStore';

describe('PKCE & Token Refresh', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('genera code_verifier, challenge S256 y valida state en callback', async () => {
    const { verifier, challenge, state } = await createPkceSession();
    expect(verifier.length).toBeGreaterThanOrEqual(43);
    expect(challenge).not.toBe(verifier);

    const consumed = consumePkceSession(state);
    expect(consumed).toBe(verifier);
    expect(() => consumePkceSession(state)).toThrow();
  });

  it('rechaza un state inválido en callback', async () => {
    await createPkceSession();
    expect(() => consumePkceSession('estado_manipulado')).toThrow(/Estado OAuth inválido/);
  });

  it('evita múltiples refresh simultáneos (single-flight) y conserva authorizedAt', async () => {
    const originalAuthTime = Date.now() - 10_000_000;
    tokenStore.set({
      accessToken: 'expired_access',
      refreshToken: 'initial_refresh',
      expiresAt: Date.now() - 5000,
      authorizedAt: originalAuthTime,
    });

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          access_token: 'new_access_token',
          token_type: 'Bearer',
          expires_in: 3600,
          refresh_token: 'rotated_refresh_token',
        }),
        { status: 200 }
      )
    );

    const [res1, res2] = await Promise.all([
      refreshAccessToken(true),
      refreshAccessToken(true),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res1.accessToken).toBe('new_access_token');
    expect(res2.refreshToken).toBe('rotated_refresh_token');
    expect(res1.authorizedAt).toBe(originalAuthTime);
  });

  it('ante invalid_grant borra los tokens y lanza AuthError sin reintentar', async () => {
    tokenStore.set({
      accessToken: 'expired',
      refreshToken: 'revoked_refresh',
      expiresAt: Date.now() - 1000,
      authorizedAt: Date.now() - 100_000,
    });

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 })
    );

    await expect(refreshAccessToken(true)).rejects.toBeInstanceOf(AuthError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(tokenStore.get()).toBeNull();
  });
});
