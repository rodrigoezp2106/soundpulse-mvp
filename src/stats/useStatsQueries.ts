import { useQuery } from '@tanstack/react-query';
import { TimeRange } from '../spotify/types';
import { spotifyStatsSource, StatsSource } from './statsSource';

export function useTopTracks(timeRange: TimeRange, source: StatsSource = spotifyStatsSource) {
  return useQuery({
    queryKey: ['top-tracks', timeRange],
    queryFn: () => source.getTopTracks(timeRange),
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: false,
  });
}

export function useTopArtists(timeRange: TimeRange, source: StatsSource = spotifyStatsSource) {
  return useQuery({
    queryKey: ['top-artists', timeRange],
    queryFn: () => source.getTopArtists(timeRange),
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: false,
  });
}

export function useRecentlyPlayed(source: StatsSource = spotifyStatsSource) {
  return useQuery({
    queryKey: ['recently-played'],
    queryFn: () => source.getRecentlyPlayed(),
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: false,
  });
}
