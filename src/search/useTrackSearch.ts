import { useQuery } from '@tanstack/react-query';
import { spotifyClient } from '../spotify/httpClient';

export function useTrackSearch(query: string, page: number) {
  const normalized = query.trim();
  return useQuery({
    queryKey: ['track-search', normalized, page],
    queryFn: () => spotifyClient.searchTracks(normalized, page),
    enabled: normalized.length >= 2,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: false,
  });
}
