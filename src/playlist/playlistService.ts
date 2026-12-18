import { z } from 'zod';
import { spotifyClient } from '../spotify/httpClient';
import { CreatedPlaylistResult, TimeRange, TrackItem } from '../spotify/types';

export const createPlaylistFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Ingresá un nombre para la playlist.')
    .max(100, 'El nombre no puede superar los 100 caracteres.'),
  description: z
    .string()
    .trim()
    .max(260, 'La descripción no puede superar los 260 caracteres.')
    .optional()
    .default(''),
  trackCount: z
    .number({ invalid_type_error: 'Ingresá un número válido.' })
    .int('Debe ser un número entero.')
    .min(1, 'Mínimo 1 canción.')
    .max(200, 'Máximo 200 canciones.'),
});

export type CreatePlaylistInput = z.infer<typeof createPlaylistFormSchema>;

const SPOTIFY_TRACK_URI_REGEX = /^spotify:track:[a-zA-Z0-9]{22}$/;
const SPOTIFY_MAX_URIS_PER_REQUEST = 100;

/**
 * Filtra URIs inválidos y duplicados manteniendo estrictamente el orden original.
 */
export function sanitizeAndDeduplicateUris(tracks: TrackItem[], requestedCount: number): string[] {
  const seen = new Set<string>();
  const validUris: string[] = [];

  for (const track of tracks) {
    if (!SPOTIFY_TRACK_URI_REGEX.test(track.uri)) continue;
    if (seen.has(track.uri)) continue;
    seen.add(track.uri);
    validUris.push(track.uri);
    if (validUris.length >= requestedCount) break;
  }

  return validUris;
}

export function isVibeDeckPlaylist(description: string): boolean {
  return /\[vd:[a-f0-9]{8}\]/i.test(description);
}

export async function replaceVibeDeckPlaylist(
  playlistId: string,
  tracks: TrackItem[],
  deps: Pick<typeof spotifyClient, 'replacePlaylistItems'> = spotifyClient
): Promise<void> {
  const uris = sanitizeAndDeduplicateUris(tracks, tracks.length);
  if (uris.length === 0) throw new PlaylistCreationError('La lista no contiene canciones válidas.');
  await deps.replacePlaylistItems(playlistId, uris);
}

export function formatTopForCopy(tracks: TrackItem[]): string {
  return tracks
    .slice(0, 50)
    .map((track, index) => `${index + 1}. ${track.name} — ${track.artists.map((artist) => artist.name).join(', ')} (${track.spotifyUrl})`)
    .join('\n');
}

/**
 * Calcula las N canciones más repetidas a través de múltiples playlists del usuario.
 * - Cuenta apariciones por canción única en cada playlist (evita inflación si una misma
 *   playlist tuviera el tema duplicado dos veces).
 * - Ordena por cantidad de playlists en las que aparece (descendente) y luego por orden de aparición.
 */
export function computeMostRepeatedPlaylistTracks(
  playlistsTracks: TrackItem[][],
  limit = 200
): TrackItem[] {
  const counter = new Map<
    string,
    {
      track: TrackItem;
      count: number;
      firstSeenOrder: number;
    }
  >();

  let sequence = 0;

  for (const playlist of playlistsTracks) {
    const uniqueInThisPlaylist = new Set<string>();
    for (const track of playlist) {
      if (!SPOTIFY_TRACK_URI_REGEX.test(track.uri)) continue;
      if (uniqueInThisPlaylist.has(track.uri)) continue;
      uniqueInThisPlaylist.add(track.uri);

      const existing = counter.get(track.uri);
      if (!existing) {
        counter.set(track.uri, {
          track,
          count: 1,
          firstSeenOrder: sequence++,
        });
      } else {
        existing.count += 1;
      }
    }
  }

  return Array.from(counter.values())
    .sort((a, b) => {
      if (b.count !== a.count) {
        return b.count - a.count;
      }
      return a.firstSeenOrder - b.firstSeenOrder;
    })
    .slice(0, limit)
    .map((entry, idx) => ({
      ...entry.track,
      rank: idx + 1,
      playlistOccurrences: entry.count,
    }));
}

export interface RepeatedTracksDeps {
  listAllUserPlaylists: typeof spotifyClient.listAllUserPlaylists;
  getPlaylistDetailedTracks: typeof spotifyClient.getPlaylistDetailedTracks;
}

export async function fetchTopRepeatedTracksAcrossPlaylists(
  deps: RepeatedTracksDeps = spotifyClient,
  onProgress?: (scanned: number, total: number) => void
): Promise<{ tracks: TrackItem[]; scannedPlaylists: number }> {
  const playlists = await deps.listAllUserPlaylists(200);
  const allPlaylistsTracks: TrackItem[][] = [];

  for (let i = 0; i < playlists.length; i++) {
    const pl = playlists[i];
    onProgress?.(i + 1, playlists.length);
    const items = await deps.getPlaylistDetailedTracks(pl.id, 500);
    allPlaylistsTracks.push(items);
  }

  const top200 = computeMostRepeatedPlaylistTracks(allPlaylistsTracks, 200);
  return {
    tracks: top200,
    scannedPlaylists: playlists.length,
  };
}

function generateRequestTag(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `[vd:${hex}]`;
}

export class PlaylistCreationError extends Error {
  constructor(
    message: string,
    public readonly verificationFailed: boolean = false
  ) {
    super(message);
    this.name = 'PlaylistCreationError';
  }
}

export interface CreatePlaylistDeps {
  listUserPlaylists: typeof spotifyClient.listUserPlaylists;
  createPrivatePlaylist: typeof spotifyClient.createPrivatePlaylist;
  getPlaylistItemUris: typeof spotifyClient.getPlaylistItemUris;
  addItemsToPlaylist: typeof spotifyClient.addItemsToPlaylist;
  getPlaylistById: typeof spotifyClient.getPlaylistById;
}

async function addItemsInChunks(
  addItemsToPlaylist: CreatePlaylistDeps['addItemsToPlaylist'],
  playlistId: string,
  uris: string[]
): Promise<void> {
  for (let i = 0; i < uris.length; i += SPOTIFY_MAX_URIS_PER_REQUEST) {
    const chunk = uris.slice(i, i + SPOTIFY_MAX_URIS_PER_REQUEST);
    await addItemsToPlaylist(playlistId, chunk);
  }
}

export async function createPrivateTopPlaylist(
  rawInput: CreatePlaylistInput,
  availableTracks: TrackItem[],
  options: { timeRange?: TimeRange; sourceLabel?: string },
  deps: CreatePlaylistDeps = spotifyClient
): Promise<CreatedPlaylistResult> {
  const parsed = createPlaylistFormSchema.parse(rawInput);
  const uris = sanitizeAndDeduplicateUris(availableTracks, parsed.trackCount);

  if (uris.length === 0) {
    throw new PlaylistCreationError('No hay canciones válidas disponibles para crear la playlist.');
  }

  const tag = generateRequestTag();
  const fullDescription = parsed.description ? `${parsed.description} ${tag}` : tag;

  // --- PASO 4: Crear playlist privada con verificación ante timeout ---
  let playlist: Awaited<ReturnType<typeof deps.createPrivatePlaylist>> | null = null;

  try {
    playlist = await deps.createPrivatePlaylist({
      name: parsed.name,
      description: fullDescription,
    });
  } catch {
    let existingPlaylists: Awaited<ReturnType<typeof deps.listUserPlaylists>>;
    try {
      existingPlaylists = await deps.listUserPlaylists(50);
    } catch {
      throw new PlaylistCreationError(
        'Hubo un error al crear la playlist y no pudimos verificar si se creó en tu cuenta. Revisá tu biblioteca en Spotify antes de volver a intentar.',
        true
      );
    }

    const found = existingPlaylists.find((p) => p.description.includes(tag));
    if (found) {
      playlist = found;
    } else {
      try {
        playlist = await deps.createPrivatePlaylist({
          name: parsed.name,
          description: fullDescription,
        });
      } catch {
        throw new PlaylistCreationError(
          'No se pudo crear la playlist después de verificar. Intentá nuevamente más tarde.',
          false
        );
      }
    }
  }

  // --- PASO 5: Agregar canciones en bloques de hasta 100 con verificación de faltantes ---
  try {
    await addItemsInChunks(deps.addItemsToPlaylist, playlist.id, uris);
  } catch {
    let existingUris: string[];
    try {
      existingUris = await deps.getPlaylistItemUris(playlist.id);
    } catch {
      throw new PlaylistCreationError(
        `La playlist "${playlist.name}" se creó, pero ocurrió un error al agregar las canciones y no pudimos verificar cuáles quedaron cargadas. Revisala en Spotify.`,
        true
      );
    }

    const existingSet = new Set(existingUris);
    const missingUris = uris.filter((uri) => !existingSet.has(uri));

    if (missingUris.length > 0) {
      try {
        await addItemsInChunks(deps.addItemsToPlaylist, playlist.id, missingUris);
      } catch {
        throw new PlaylistCreationError(
          `La playlist "${playlist.name}" se creó, pero falló la carga de ${missingUris.length} canciones restantes.`,
          false
        );
      }
    }
  }

  let finalPlaylist = playlist;
  try {
    finalPlaylist = await deps.getPlaylistById(playlist.id);
  } catch {
    // Si falla esta lectura opcional, usamos los datos que ya tenemos
  }

  return {
    id: finalPlaylist.id,
    name: finalPlaylist.name,
    description: finalPlaylist.description,
    timeRange: options.timeRange,
    sourceLabel: options.sourceLabel,
    trackCount: uris.length,
    imageUrl: finalPlaylist.imageUrl,
    spotifyUrl: finalPlaylist.spotifyUrl,
  };
}