import { z } from 'zod';
import {
  playlistDetailedTrackDtoSchema,
  playlistSummaryDtoSchema,
  recentlyPlayedItemSchema,
  spotifyFullArtistDtoSchema,
  spotifyImageSchema,
  spotifyTrackDtoSchema,
  spotifyUserDtoSchema,
} from './dtos';
import {
  ArtistItem,
  RecentlyPlayedTrack,
  SpotifyUserProfile,
  TrackItem,
} from './types';

type ImageDto = z.infer<typeof spotifyImageSchema>;

export function pickBestImage(images?: ImageDto[] | null): string | null {
  if (!images || images.length === 0) return null;
  const medium = images.find((img) => (img.width ?? 0) >= 250 && (img.width ?? 0) <= 400);
  return medium?.url ?? images[0]?.url ?? null;
}

export function mapUserProfile(dto: z.infer<typeof spotifyUserDtoSchema>): SpotifyUserProfile {
  return {
    id: dto.id,
    displayName: dto.display_name?.trim() || dto.id,
    imageUrl: pickBestImage(dto.images),
    spotifyUrl: dto.external_urls?.spotify ?? `https://open.spotify.com/user/${dto.id}`,
  };
}

export function mapTrack(dto: z.infer<typeof spotifyTrackDtoSchema>, index: number): TrackItem {
  return {
    id: dto.id,
    name: dto.name,
    uri: dto.uri,
    artists: dto.artists.map((a) => ({
      id: a.id,
      name: a.name,
      spotifyUrl: a.external_urls?.spotify ?? `https://open.spotify.com/artist/${a.id}`,
    })),
    albumId: dto.album.id,
    albumName: dto.album.name,
    albumImageUrl: pickBestImage(dto.album.images),
    spotifyUrl: dto.external_urls?.spotify ?? `https://open.spotify.com/track/${dto.id}`,
    rank: index + 1,
  };
}

export function mapPlaylistTrack(
  dto: z.infer<typeof playlistDetailedTrackDtoSchema>,
  index: number
): TrackItem | null {
  if (dto.is_local || !dto.uri.startsWith('spotify:track:')) {
    return null;
  }
  const id = dto.id || dto.uri.replace('spotify:track:', '');
  const albumId = dto.album?.id || `album-${id}`;
  return {
    id,
    name: dto.name,
    uri: dto.uri,
    artists: dto.artists.map((a, idx) => ({
      id: a.id || `artist-${idx}`,
      name: a.name,
      spotifyUrl: a.external_urls?.spotify ?? (a.id ? `https://open.spotify.com/artist/${a.id}` : 'https://open.spotify.com'),
    })),
    albumId,
    albumName: dto.album?.name ?? 'Álbum',
    albumImageUrl: pickBestImage(dto.album?.images),
    spotifyUrl: dto.external_urls?.spotify ?? `https://open.spotify.com/track/${id}`,
    rank: index + 1,
  };
}

export function mapArtist(
  dto: z.infer<typeof spotifyFullArtistDtoSchema>,
  index: number
): ArtistItem {
  return {
    id: dto.id,
    name: dto.name,
    imageUrl: pickBestImage(dto.images),
    spotifyUrl: dto.external_urls?.spotify ?? `https://open.spotify.com/artist/${dto.id}`,
    rank: index + 1,
    genres: dto.genres,
  };
}

export function mapRecentlyPlayed(
  dto: z.infer<typeof recentlyPlayedItemSchema>
): RecentlyPlayedTrack {
  const mapped = mapTrack(dto.track, 0);
  const { rank: _unused, ...trackWithoutRank } = mapped;
  return {
    track: trackWithoutRank,
    playedAt: dto.played_at,
  };
}

export function mapPlaylistSummary(dto: z.infer<typeof playlistSummaryDtoSchema>) {
  return {
    id: dto.id,
    name: dto.name,
    description: dto.description ?? '',
    imageUrl: pickBestImage(dto.images),
    spotifyUrl: dto.external_urls?.spotify ?? `https://open.spotify.com/playlist/${dto.id}`,
    totalTracks: dto.tracks?.total ?? 0,
  };
}
