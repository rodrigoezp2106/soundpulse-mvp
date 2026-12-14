import { z } from 'zod';

const TOKEN_STORAGE_KEY = 'vd_spotify_tokens_v1';

export const storedTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.number(),
  authorizedAt: z.number(),
});

export type StoredTokens = z.infer<typeof storedTokensSchema>;

const EXPIRY_BUFFER_MS = 60_000;

export const tokenStore = {
  get(): StoredTokens | null {
    try {
      const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!raw) return null;
      const parsed = storedTokensSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        this.clear();
        return null;
      }
      return parsed.data;
    } catch {
      this.clear();
      return null;
    }
  },

  set(tokens: StoredTokens): void {
    localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokens));
  },

  clear(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  },

  isExpired(tokens: StoredTokens): boolean {
    return Date.now() >= tokens.expiresAt - EXPIRY_BUFFER_MS;
  },
};
