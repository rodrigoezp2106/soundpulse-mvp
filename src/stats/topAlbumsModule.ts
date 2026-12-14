import { env } from '../config/env';
import { AlbumItem, TrackItem } from '../spotify/types';

export const isTopAlbumsEnabled = (): boolean => env.VITE_ENABLE_TOP_ALBUMS;

export function computeTopAlbumsFromTracks(tracks: TrackItem[], limit = 5): AlbumItem[] {
  if (!isTopAlbumsEnabled() || tracks.length === 0) {
    return [];
  }

  const grouped = new Map<string, AlbumItem>();

  for (const track of tracks) {
    const existing = grouped.get(track.albumId);
    if (!existing) {
      grouped.set(track.albumId, {
        id: track.albumId,
        name: track.albumName,
        artistsLabel: track.artists.map((a) => a.name).join(', '),
        imageUrl: track.albumImageUrl,
        spotifyUrl: `https://open.spotify.com/album/${track.albumId}`,
        trackCount: 1,
        bestRank: track.rank,
      });
    } else {
      existing.trackCount += 1;
      if (track.rank < existing.bestRank) {
        existing.bestRank = track.rank;
      }
      if (!existing.imageUrl && track.albumImageUrl) {
        existing.imageUrl = track.albumImageUrl;
      }
    }
  }

  return Array.from(grouped.values())
    .sort((a, b) => {
      if (b.trackCount !== a.trackCount) {
        return b.trackCount - a.trackCount;
      }
      return a.bestRank - b.bestRank;
    })
    .slice(0, limit);
}
