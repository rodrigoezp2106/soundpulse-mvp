import React, { useEffect, useState } from 'react';
import { TrackItem } from '../spotify/types';
import { useTrackSearch } from './useTrackSearch';
import styles from '../stats/DashboardPage.module.css';

interface TrackSearchProps {
  onAdd: (track: TrackItem) => void;
  selectedUris: Set<string>;
  maxItems: number;
}

export const TrackSearch: React.FC<TrackSearchProps> = ({ onAdd, selectedUris, maxItems }) => {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const search = useTrackSearch(query, page);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(0);
      setQuery(input);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [input]);

  return (
    <section className={styles.panel} aria-labelledby="search-heading">
      <h2 id="search-heading" className={styles.panelTitle}>Buscar canciones</h2>
      <input
        className={styles.input}
        type="search"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        placeholder="Buscá por canción o artista"
        aria-label="Buscar canciones"
      />
      {query.trim().length > 0 && query.trim().length < 2 && <p className={styles.loadingText}>Escribí al menos 2 caracteres.</p>}
      {search.isLoading && <p className={styles.loadingText}>Buscando...</p>}
      {search.error && <div className={styles.errorBanner} role="alert">No se pudo realizar la búsqueda.</div>}
      {search.data && (
        <>
          <ul className={styles.recentList}>
            {search.data.tracks.map((track) => (
              <li className={styles.recentItem} key={track.uri}>
                <div className={styles.itemInfo}>
                  <span className={styles.itemTitle}>{track.name}</span>
                  <span className={styles.itemSubtitle}>{track.artists.map((artist) => artist.name).join(', ')}</span>
                </div>
                <button
                  type="button"
                  className={styles.tab}
                  onClick={() => onAdd(track)}
                  disabled={selectedUris.has(track.uri) || selectedUris.size >= maxItems}
                >
                  {selectedUris.has(track.uri) ? 'Agregada' : 'Agregar'}
                </button>
              </li>
            ))}
          </ul>
          <div className={styles.tabs} aria-label="Paginación de búsqueda">
            <button type="button" className={styles.tab} disabled={page === 0} onClick={() => setPage((current) => current - 1)}>Anterior</button>
            <span className={styles.tab}>Página {page + 1}</span>
            <button type="button" className={styles.tab} disabled={(page + 1) * 10 >= search.data.total} onClick={() => setPage((current) => current + 1)}>Siguiente</button>
          </div>
        </>
      )}
    </section>
  );
};
