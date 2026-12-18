import { z } from 'zod';
import { AuthError, getValidAccessToken, refreshAccessToken } from '../auth/authService';
import {
  playlistDetailedItemsResponseSchema,
  playlistItemsResponseSchema,
  playlistSummaryDtoSchema,
  recentlyPlayedResponseSchema,
  searchTracksResponseSchema,
  spotifyUserDtoSchema,
  topArtistsResponseSchema,
  topTracksResponseSchema,
  userPlaylistsResponseSchema,
} from './dtos';
import { SpotifyApiError } from './errors';
import {
  mapArtist,
  mapPlaylistSummary,
  mapPlaylistTrack,
  mapRecentlyPlayed,
  mapTrack,
  mapUserProfile,
} from './mappers';
import { ArtistItem, RecentlyPlayedTrack, SpotifyUserProfile, TimeRange, TrackItem } from './types';
import { MAX_TOP_TRACKS } from '../shared/constants';

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const TOP_TRACKS_PAGE_SIZE = 50;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT';
  body?: unknown;
  isRead?: boolean;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfter(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const seconds = Number(headerValue);
  if (!Number.isNaN(seconds) && seconds >= 0) {
    return Math.min(seconds, 30);
  }
  return undefined;
}

async function rawSpotifyFetch<TSchema extends z.ZodTypeAny>(
  pathOrUrl: string,
  schema: TSchema,
  options: RequestOptions = {}
): Promise<z.infer<TSchema>> {
  const method = options.method ?? 'GET';
  const isRead = options.isRead ?? method === 'GET';
  const maxRetries = isRead ? 2 : 0;

  const targetUrl = pathOrUrl.startsWith('https://')
    ? pathOrUrl
    : `${SPOTIFY_API_BASE}${pathOrUrl}`;

  let attempt = 0;
  let hasRefreshedOn401 = false;

  while (true) {
    let token: string;
    try {
      token = await getValidAccessToken();
    } catch (err) {
      if (err instanceof AuthError) {
        throw new SpotifyApiError(err.message, 'UNAUTHORIZED', 401);
      }
      throw err;
    }

    let response: Response;
    try {
      response = await fetch(targetUrl, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
      });
    } catch {
      if (attempt < maxRetries) {
        attempt++;
        await sleep(300 * 2 ** attempt);
        continue;
      }
      throw new SpotifyApiError(
        'Error de red al comunicarse con Spotify.',
        'NETWORK_ERROR'
      );
    }

    if (response.status === 401) {
      if (!hasRefreshedOn401) {
        hasRefreshedOn401 = true;
        try {
          await refreshAccessToken(true);
          continue;
        } catch {
          throw new SpotifyApiError(
            'Tu sesión venció. Volvé a iniciar sesión.',
            'UNAUTHORIZED',
            401
          );
        }
      }
      throw new SpotifyApiError('No autorizado.', 'UNAUTHORIZED', 401);
    }

    if (response.status === 403) {
      throw new SpotifyApiError(
        'Acceso denegado (403). Verificá los permisos o que tu usuario esté habilitado en el Developer Dashboard.',
        'FORBIDDEN',
        403
      );
    }

    if (response.status === 429) {
      const rawText = await response.text().catch(() => '');
      if (rawText.includes('QUOTA_EXCEEDED')) {
        throw new SpotifyApiError(
          'Se alcanzó el límite de cuota de la aplicación en Spotify (QUOTA_EXCEEDED).',
          'QUOTA_EXCEEDED',
          429
        );
      }

      const retryAfter = parseRetryAfter(response.headers.get('Retry-After'));
      if (attempt < maxRetries) {
        attempt++;
        const waitMs = retryAfter !== undefined ? retryAfter * 1000 : 1000 * 2 ** attempt;
        await sleep(waitMs);
        continue;
      }

      throw new SpotifyApiError(
        'Spotify limitó temporalmente las peticiones (429). Intentá en unos segundos.',
        'RATE_LIMITED',
        429,
        retryAfter
      );
    }

    if (response.status >= 500) {
      if (attempt < maxRetries) {
        attempt++;
        await sleep(400 * 2 ** attempt);
        continue;
      }
      throw new SpotifyApiError(
        'Spotify presenta inconvenientes temporales (5xx).',
        'SERVER_ERROR',
        response.status
      );
    }

    if (!response.ok) {
      throw new SpotifyApiError(
        `Error inesperado de Spotify (${response.status}).`,
        'UNKNOWN',
        response.status
      );
    }

    const json = await response.json();
    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      throw new SpotifyApiError(
        'La respuesta de Spotify no tiene el formato esperado.',
        'VALIDATION_ERROR'
      );
    }

    return parsed.data;
  }
}

export const spotifyClient = {
  async getCurrentUser(): Promise<SpotifyUserProfile> {
    const dto = await rawSpotifyFetch('/me', spotifyUserDtoSchema, { isRead: true });
    return mapUserProfile(dto);
  },

  async getTopTracks(timeRange: TimeRange): Promise<TrackItem[]> {
    const tracks: TrackItem[] = [];

    for (let offset = 0; offset < MAX_TOP_TRACKS; offset += TOP_TRACKS_PAGE_SIZE) {
      const dto = await rawSpotifyFetch(
        `/me/top/tracks?time_range=${timeRange}&limit=${TOP_TRACKS_PAGE_SIZE}&offset=${offset}`,
        topTracksResponseSchema,
        { isRead: true }
      );
      tracks.push(...dto.items.map((track, index) => mapTrack(track, tracks.length + index)));

      if (
        dto.items.length < TOP_TRACKS_PAGE_SIZE ||
        (dto.total !== undefined && tracks.length >= dto.total)
      ) {
        break;
      }
    }

    return tracks;
  },

  async getTopArtists(timeRange: TimeRange): Promise<ArtistItem[]> {
    const dto = await rawSpotifyFetch(
      `/me/top/artists?time_range=${timeRange}&limit=50`,
      topArtistsResponseSchema,
      { isRead: true }
    );
    return dto.items.map(mapArtist);
  },

  async getRecentlyPlayed(): Promise<RecentlyPlayedTrack[]> {
    const dto = await rawSpotifyFetch(
      '/me/player/recently-played?limit=50',
      recentlyPlayedResponseSchema,
      { isRead: true }
    );
    return dto.items.map(mapRecentlyPlayed);
  },

  async searchTracks(query: string, page = 0): Promise<{ tracks: TrackItem[]; total: number }> {
    const dto = await rawSpotifyFetch(
      `/search?type=track&limit=10&offset=${page * 10}&q=${encodeURIComponent(query)}`,
      searchTracksResponseSchema,
      { isRead: true }
    );
    return { tracks: dto.tracks.items.map(mapTrack), total: dto.tracks.total };
  },

  async listUserPlaylists(limit = 50) {
    const dto = await rawSpotifyFetch(
      `/me/playlists?limit=${limit}`,
      userPlaylistsResponseSchema,
      { isRead: true }
    );
    return dto.items.map(mapPlaylistSummary);
  },

  async listAllUserPlaylists(maxPlaylists = 200) {
    const all: ReturnType<typeof mapPlaylistSummary>[] = [];
    let nextUrl: string | null = '/me/playlists?limit=50';

    while (nextUrl && all.length < maxPlaylists) {
      const dto: z.infer<typeof userPlaylistsResponseSchema> = await rawSpotifyFetch(
        nextUrl,
        userPlaylistsResponseSchema,
        { isRead: true }
      );
      all.push(...dto.items.map(mapPlaylistSummary));
      nextUrl = dto.next ?? null;
    }

    return all.slice(0, maxPlaylists);
  },

  async getPlaylistDetailedTracks(playlistId: string, maxTracks = 500): Promise<TrackItem[]> {
    const tracks: TrackItem[] = [];
    let nextUrl: string | null = `/playlists/${encodeURIComponent(playlistId)}/items?limit=100`;

    while (nextUrl && tracks.length < maxTracks) {
      const dto: z.infer<typeof playlistDetailedItemsResponseSchema> = await rawSpotifyFetch(
        nextUrl,
        playlistDetailedItemsResponseSchema,
        { isRead: true }
      );

      for (const entry of dto.items) {
        const rawTrack = entry.track ?? entry.item;
        if (!rawTrack) continue;
        const mapped = mapPlaylistTrack(rawTrack, tracks.length);
        if (mapped) {
          tracks.push(mapped);
        }
      }

      nextUrl = dto.next ?? null;
    }

    return tracks;
  },

  async getPlaylistById(playlistId: string) {
    const dto = await rawSpotifyFetch(
      `/playlists/${encodeURIComponent(playlistId)}`,
      playlistSummaryDtoSchema,
      { isRead: true }
    );
    return mapPlaylistSummary(dto);
  },

  async getPlaylistItemUris(playlistId: string): Promise<string[]> {
    const dto = await rawSpotifyFetch(
      `/playlists/${encodeURIComponent(playlistId)}/items?limit=100`,
      playlistItemsResponseSchema,
      { isRead: true }
    );
    return dto.items
      .map((item) => item.track?.uri)
      .filter((uri): uri is string => Boolean(uri));
  },

  async createPrivatePlaylist(input: { name: string; description: string }) {
    const dto = await rawSpotifyFetch(
      '/me/playlists',
      playlistSummaryDtoSchema,
      {
        method: 'POST',
        isRead: false,
        body: {
          name: input.name,
          description: input.description,
          public: false,
        },
      }
    );
    return mapPlaylistSummary(dto);
  },

  async addItemsToPlaylist(playlistId: string, uris: string[]): Promise<void> {
    // Spotify permite hasta 100 ítems por llamada POST /playlists/{id}/items
    for (let i = 0; i < uris.length; i += 100) {
      const chunk = uris.slice(i, i + 100);
      await rawSpotifyFetch(
        `/playlists/${encodeURIComponent(playlistId)}/items`,
        z.object({ snapshot_id: z.string().optional() }),
        {
          method: 'POST',
          isRead: false,
          body: { uris: chunk },
        }
      );
    }
  },

  async replacePlaylistItems(playlistId: string, uris: string[]): Promise<void> {
    await rawSpotifyFetch(
      `/playlists/${encodeURIComponent(playlistId)}/items`,
      z.object({ snapshot_id: z.string().optional() }),
      { method: 'PUT', isRead: false, body: { uris: uris.slice(0, 100) } }
    );
    if (uris.length > 100) {
      await spotifyClient.addItemsToPlaylist(playlistId, uris.slice(100));
    }
  },
};
