import React from 'react';
import { useTopArtists, useTopTracks } from '../stats/useStatsQueries';
import { getTimeRangeLabel, localize, useLanguage } from '../shared/useLanguage';
import { TrackItem } from '../spotify/types';
import { ANALYTICS_PERIODS, compareRankings, intersectionAcrossPeriods, weightedGenres } from './analytics';
import styles from '../stats/DashboardPage.module.css';

interface AnalyticsPanelProps { onAdd: (track: TrackItem) => void; }

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ onAdd }) => {
  const language = useLanguage();
  const text = (spanish: string, english: string) => localize(language, spanish, english);
  const tracks = ANALYTICS_PERIODS.map((period) => useTopTracks(period));
  const artists = useTopArtists('medium_term');
  const changes = tracks[2].data && tracks[1].data ? compareRankings(tracks[2].data, tracks[1].data).slice(0, 10) : [];
  const intersection = tracks.every((query) => query.data) ? intersectionAcrossPeriods(tracks.map((query) => query.data ?? [])) : [];
  const genres = weightedGenres(artists.data ?? []).slice(0, 8);
  return (
    <section className={styles.panel} aria-labelledby="analytics-heading">
      <h2 id="analytics-heading" className={styles.panelTitle}>{text('Análisis experimental', 'Experimental analysis')}</h2>
      <p className={styles.disclaimer}>{text('Estimaciones por afinidad sobre tus Top 50; no representan reproducciones exactas.', 'Affinity estimates based on your Top 50; they do not represent exact play counts.')}</p>
      {changes.length > 0 && <ul className={styles.rankList}>{changes.map((change) => <li className={styles.rankItem} key={change.id}><span className={styles.rankNumber}>{change.currentRank}</span><span className={styles.itemInfo}><span className={styles.itemTitle}>{change.name}</span><span className={styles.itemSubtitle}>{change.movement} {text('desde', 'from')} {change.previousRank}</span></span></li>)}</ul>}
      {intersection.length > 0 && <div><h3>{text('Presentes en los tres períodos', 'Appearing in all three periods')}</h3><button type="button" className={styles.tab} onClick={() => intersection.forEach(onAdd)}>{text('Enviar a lista de trabajo', 'Add to worklist')} ({intersection.length})</button><p className={styles.itemSubtitle}>{intersection.map((track) => track.name).join(' · ')}</p></div>}
      {genres.length > 0 && <div><h3>{text('Géneros predominantes', 'Top genres')} · {getTimeRangeLabel(language, 'medium_term')}</h3><p className={styles.itemSubtitle}>{genres.map((item) => `${item.genre} (${item.score})`).join(' · ')}</p></div>}
    </section>
  );
};
