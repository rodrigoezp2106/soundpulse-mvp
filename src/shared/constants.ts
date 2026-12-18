import { TimeRange } from '../spotify/types';

export const MAX_WORKLIST_TRACKS = 100;
export const MAX_TOP_TRACKS = 100;

export const TIME_RANGE_LABELS: Record<TimeRange, string> = {
  short_term: 'Últimas 4 semanas',
  medium_term: 'Últimos 6 meses',
  long_term: 'Ultimo año',
};
