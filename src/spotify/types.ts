export type TimeRange = 'short_term' | 'medium_term' | 'long_term';

export interface SpotifyUserProfile {
  id: string;
  displayName: string;
  imageUrl: string | null;
  spotifyUrl: string;
}

export interface TrackItem {
  id: string;
  name: string;
  uri: string;
  artists: { id: string; name: string; spotifyUrl: string }[];
  albumId: string;
  albumName: string;
  albumImageUrl: string | null;
  spotifyUrl: string;
  rank: number;
  playlistOccurrences?: number;
}

export interface ArtistItem {
  id: string;
  name: string;
  imageUrl: string | null;
  spotifyUrl: string;
  rank: number;
  genres?: string[];
}

export interface AlbumItem {
  id: string;
  name: string;
  artistsLabel: string;
  imageUrl: string | null;
  spotifyUrl: string;
  trackCount: number;
  bestRank: number;
}

export interface RecentlyPlayedTrack {
  track: Omit<TrackItem, 'rank'>;
  playedAt: string;
}

export interface CreatedPlaylistResult {
  id: string;
  name: string;
  description: string;
  timeRange?: TimeRange;
  sourceLabel?: string;
  trackCount: number;
  imageUrl: string | null;
  spotifyUrl: string;
}
