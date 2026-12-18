import { ArtistItem, TrackItem, TimeRange } from '../spotify/types';

export type Movement = 'nueva' | 'sube' | 'baja' | 'estable';

export interface RankingChange {
  id: string;
  name: string;
  currentRank: number | null;
  previousRank: number | null;
  movement: Movement;
}

export function compareRankings(current: TrackItem[], previous: TrackItem[]): RankingChange[] {
  const oldRanks = new Map(previous.map((item) => [item.id, item.rank]));
  return current.map((item) => {
    const previousRank = oldRanks.get(item.id) ?? null;
    return {
      id: item.id,
      name: item.name,
      currentRank: item.rank,
      previousRank,
      movement: previousRank === null ? 'nueva' : item.rank < previousRank ? 'sube' : item.rank > previousRank ? 'baja' : 'estable',
    };
  });
}

export function intersectionAcrossPeriods(periods: TrackItem[][]): TrackItem[] {
  if (periods.length !== 3) return [];
  const ids = new Set(periods[0].map((track) => track.id));
  for (const period of periods.slice(1)) {
    const periodIds = new Set(period.map((track) => track.id));
    for (const id of ids) if (!periodIds.has(id)) ids.delete(id);
  }
  return periods[0].filter((track) => ids.has(track.id));
}

export function weightedGenres(artists: ArtistItem[]): Array<{ genre: string; score: number }> {
  const scores = new Map<string, number>();
  artists.forEach((artist, index) => {
    const weight = artists.length - index;
    for (const genre of artist.genres ?? []) scores.set(genre, (scores.get(genre) ?? 0) + weight);
  });
  return [...scores.entries()]
    .map(([genre, score]) => ({ genre, score }))
    .sort((a, b) => b.score - a.score);
}

export const ANALYTICS_PERIODS: TimeRange[] = ['short_term', 'medium_term', 'long_term'];
