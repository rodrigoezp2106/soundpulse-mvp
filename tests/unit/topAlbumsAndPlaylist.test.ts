import { describe, expect, it, vi } from 'vitest';
import { computeTopAlbumsFromTracks } from '../../src/stats/topAlbumsModule';
import {
  computeMostRepeatedPlaylistTracks,
  createPrivateTopPlaylist,
  sanitizeAndDeduplicateUris,
} from '../../src/playlist/playlistService';
import { TrackItem } from '../../src/spotify/types';

const makeTrack = (rank: number, albumId: string, albumName: string, uri?: string): TrackItem => ({
  id: `track-${rank}`,
  name: `Song ${rank}`,
  uri: uri ?? `spotify:track:${String(rank).padStart(22, 'a')}`,
  artists: [{ id: 'art-1', name: 'Artist 1', spotifyUrl: 'https://open.spotify.com/artist/1' }],
  albumId,
  albumName,
  albumImageUrl: 'https://i.scdn.co/image/cover',
  spotifyUrl: `https://open.spotify.com/track/${rank}`,
  rank,
});

describe('Cálculo de Top 5 Álbumes, Canciones Repetidas y Playlist Idempotente', () => {
  it('agrupa por albumId, ordena por cantidad y desempata por mejor posición', () => {
    const tracks: TrackItem[] = [
      makeTrack(1, 'alb-A', 'Álbum A'),
      makeTrack(2, 'alb-B', 'Álbum B'),
      makeTrack(3, 'alb-C', 'Álbum C'),
      makeTrack(4, 'alb-B', 'Álbum B'),
      makeTrack(5, 'alb-C', 'Álbum C'),
      makeTrack(6, 'alb-A', 'Álbum A'),
      makeTrack(7, 'alb-C', 'Álbum C'),
    ];

    const topAlbums = computeTopAlbumsFromTracks(tracks, 5);
    expect(topAlbums.map((a) => a.id)).toEqual(['alb-C', 'alb-A', 'alb-B']);
    expect(topAlbums[0].trackCount).toBe(3);
    expect(topAlbums[1].bestRank).toBe(1);
    expect(topAlbums[2].bestRank).toBe(2);
  });

  it('calcula las canciones más repetidas entre distintas playlists sin contar duplicados internos', () => {
    const uriA = 'spotify:track:aaaaaaaaaaaaaaaaaaaaaa';
    const uriB = 'spotify:track:bbbbbbbbbbbbbbbbbbbbbb';
    const uriC = 'spotify:track:cccccccccccccccccccccc';

    const pl1 = [
      makeTrack(1, 'alb-1', 'A', uriA),
      makeTrack(2, 'alb-1', 'A', uriA), // duplicado interno en pl1 -> cuenta 1 vez para pl1
      makeTrack(3, 'alb-1', 'B', uriB),
    ];
    const pl2 = [
      makeTrack(1, 'alb-1', 'B', uriB),
      makeTrack(2, 'alb-1', 'C', uriC),
    ];
    const pl3 = [
      makeTrack(1, 'alb-1', 'B', uriB),
    ];

    const ranked = computeMostRepeatedPlaylistTracks([pl1, pl2, pl3], 100);
    expect(ranked.map((t) => t.uri)).toEqual([uriB, uriA, uriC]);
    expect(ranked[0].playlistOccurrences).toBe(3);
    expect(ranked[1].playlistOccurrences).toBe(1);
  });

  it('filtra URIs inválidos y duplicados respetando el orden', () => {
    const tracks = [
      makeTrack(1, 'alb-1', 'A', 'spotify:track:1111111111111111111111'),
      makeTrack(2, 'alb-1', 'A', 'spotify:local:invalid'),
      makeTrack(3, 'alb-1', 'A', 'spotify:track:1111111111111111111111'),
      makeTrack(4, 'alb-1', 'A', 'spotify:track:2222222222222222222222'),
    ];

    const uris = sanitizeAndDeduplicateUris(tracks, 10);
    expect(uris).toEqual([
      'spotify:track:1111111111111111111111',
      'spotify:track:2222222222222222222222',
    ]);
  });

  it('recupera playlist creada tras timeout en POST /me/playlists usando el tag corto', async () => {
    const tracks = [
      makeTrack(1, 'alb-1', 'A', 'spotify:track:1111111111111111111111'),
      makeTrack(2, 'alb-1', 'A', 'spotify:track:2222222222222222222222'),
    ];

    let capturedDescription = '';
    const deps = {
      createPrivatePlaylist: vi.fn(async ({ description }) => {
        capturedDescription = description;
        throw new Error('Network timeout');
      }),
      listUserPlaylists: vi.fn(async () => [
        {
          id: 'pl-recovered-123',
          name: 'Mi Top',
          description: capturedDescription,
          imageUrl: null,
          spotifyUrl: 'https://open.spotify.com/playlist/pl-recovered-123',
          totalTracks: 0,
        },
      ]),
      getPlaylistItemUris: vi.fn(async () => []),
      addItemsToPlaylist: vi.fn(async () => {}),
      getPlaylistById: vi.fn(async () => ({
        id: 'pl-recovered-123',
        name: 'Mi Top',
        description: capturedDescription,
        imageUrl: 'https://i.scdn.co/image/pl',
        spotifyUrl: 'https://open.spotify.com/playlist/pl-recovered-123',
        totalTracks: 2,
      })),
    };

    const result = await createPrivateTopPlaylist(
      { name: 'Mi Top', description: 'Desc', trackCount: 2 },
      tracks,
      { timeRange: 'medium_term' },
      deps
    );

    expect(deps.createPrivatePlaylist).toHaveBeenCalledTimes(1);
    expect(deps.listUserPlaylists).toHaveBeenCalledTimes(1);
    expect(deps.addItemsToPlaylist).toHaveBeenCalledWith('pl-recovered-123', [
      'spotify:track:1111111111111111111111',
      'spotify:track:2222222222222222222222',
    ]);
    expect(result.id).toBe('pl-recovered-123');
  });

  it('ante timeout en addItemsToPlaylist agrega únicamente las canciones faltantes', async () => {
    const uri1 = 'spotify:track:1111111111111111111111';
    const uri2 = 'spotify:track:2222222222222222222222';
    const tracks = [makeTrack(1, 'alb-1', 'A', uri1), makeTrack(2, 'alb-1', 'A', uri2)];

    const deps = {
      createPrivatePlaylist: vi.fn(async () => ({
        id: 'pl-999',
        name: 'Top 2',
        description: '[vd:abcd]',
        imageUrl: null,
        spotifyUrl: 'https://open.spotify.com/playlist/pl-999',
        totalTracks: 0,
      })),
      listUserPlaylists: vi.fn(async () => []),
      addItemsToPlaylist: vi
        .fn()
        .mockRejectedValueOnce(new Error('Timeout adding items'))
        .mockResolvedValueOnce(undefined),
      getPlaylistItemUris: vi.fn(async () => [uri1]),
      getPlaylistById: vi.fn(async () => ({
        id: 'pl-999',
        name: 'Top 2',
        description: '[vd:abcd]',
        imageUrl: null,
        spotifyUrl: 'https://open.spotify.com/playlist/pl-999',
        totalTracks: 2,
      })),
    };

    await createPrivateTopPlaylist(
      { name: 'Top 2', description: '', trackCount: 2 },
      tracks,
      { timeRange: 'short_term' },
      deps
    );

    expect(deps.addItemsToPlaylist).toHaveBeenCalledTimes(2);
    expect(deps.addItemsToPlaylist).toHaveBeenLastCalledWith('pl-999', [uri2]);
  });
});
