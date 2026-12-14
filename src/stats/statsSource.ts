import { spotifyClient } from '../spotify/httpClient';
import {
  ArtistItem,
  RecentlyPlayedTrack,
  TimeRange,
  TrackItem,
} from '../spotify/types';

export interface StatsSource {
  getTopTracks(timeRange: TimeRange): Promise<TrackItem[]>;
  getTopArtists(timeRange: TimeRange): Promise<ArtistItem[]>;
  getRecentlyPlayed(): Promise<RecentlyPlayedTrack[]>;
}

export const spotifyStatsSource: StatsSource = {
  getTopTracks: (timeRange) => spotifyClient.getTopTracks(timeRange),
  getTopArtists: (timeRange) => spotifyClient.getTopArtists(timeRange),
  getRecentlyPlayed: () => spotifyClient.getRecentlyPlayed(),
};
