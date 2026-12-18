import React, { useMemo, useState } from 'react';
import { SpotifyApiError } from '../spotify/errors';
import { TimeRange, TrackItem } from '../spotify/types';
import { PlaylistCreator } from '../playlist/PlaylistCreator';
import { MAX_WORKLIST_TRACKS } from '../shared/constants';
import { CoverImage } from '../shared/CoverImage';
import { EmptyState } from '../shared/EmptyState';
import { SpotifyAttribution } from '../shared/SpotifyAttribution';
import { getTimeRangeLabel, localize, useLanguage } from '../shared/useLanguage';
import { AnalyticsPanel } from '../analytics/AnalyticsPanel';
import { computeTopAlbumsFromTracks, isTopAlbumsEnabled } from './topAlbumsModule';
import { useRecentlyPlayed, useTopArtists, useTopTracks } from './useStatsQueries';
import styles from './DashboardPage.module.css';

const TIME_RANGES: TimeRange[] = ['short_term', 'medium_term', 'long_term'];

export const DashboardPage: React.FC = () => {
  const language = useLanguage();
  const [timeRange, setTimeRange] = useState<TimeRange>('medium_term');
  const [worklistTracks, setWorklistTracks] = useState<TrackItem[]>([]);
  const [activeModule, setActiveModule] = useState<'overview' | 'playlist'>('overview');

  const topTracksQuery = useTopTracks(timeRange);
  const topArtistsQuery = useTopArtists(timeRange);
  const recentlyPlayedQuery = useRecentlyPlayed();

  const allTracks = topTracksQuery.data ?? [];
  const allArtists = topArtistsQuery.data ?? [];

  const top5Tracks = allTracks.slice(0, 5);
  const top5Artists = allArtists.slice(0, 5);
  const numberOneTrack = top5Tracks[0] ?? null;
  const numberOneArtist = top5Artists[0] ?? null;

  const addToWorklist = (track: TrackItem) => {
    setWorklistTracks((current) =>
      current.some((item) => item.uri === track.uri) || current.length >= MAX_WORKLIST_TRACKS
        ? current
        : [...current, track]
    );
  };

  const removeFromWorklist = (trackUri: string) => {
    setWorklistTracks((current) => current.filter((track) => track.uri !== trackUri));
  };

  const albumsModuleActive = isTopAlbumsEnabled();
  const top5Albums = useMemo(
    () => (albumsModuleActive ? computeTopAlbumsFromTracks(allTracks, 5) : []),
    [albumsModuleActive, allTracks]
  );

  const primaryError = (topTracksQuery.error || topArtistsQuery.error) as SpotifyApiError | null;

  return (
    <main className={styles.container}>
      <div className={styles.topBar}>
        <div>
          <h1 className={styles.pageTitle}>{localize(language, 'Tus estadísticas musicales', 'Your music stats')}</h1>
          <p className={styles.pageSubtitle}>
            {localize(language, 'Explorá tus favoritos por período y armá playlists privadas al instante.', 'Explore your favorites by period and create private playlists instantly.')}
          </p>
        </div>
        <SpotifyAttribution />
      </div>

      <div className={styles.moduleTabs} role="tablist" aria-label={localize(language, 'Módulos', 'Modules')}>
        <button
          type="button"
          role="tab"
          aria-selected={activeModule === 'overview'}
          className={`${styles.moduleTab} ${activeModule === 'overview' ? styles.moduleTabActive : ''}`}
          onClick={() => setActiveModule('overview')}
        >
          {localize(language, 'Estadísticas', 'Stats')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeModule === 'playlist'}
          className={`${styles.moduleTab} ${activeModule === 'playlist' ? styles.moduleTabActive : ''}`}
          onClick={() => setActiveModule('playlist')}
        >
          {localize(language, 'Crear Playlists', 'Create Playlists')}
        </button>
      </div>

      {activeModule === 'overview' ? (
        <>

      {/* Selector de período */}
      <div className={styles.tabs} role="tablist" aria-label={localize(language, 'Período de tiempo', 'Time period')}>
        {TIME_RANGES.map((range) => (
          <button
            key={range}
            type="button"
            role="tab"
            aria-selected={timeRange === range}
            className={`${styles.tab} ${timeRange === range ? styles.tabActive : ''}`}
            onClick={() => setTimeRange(range)}
          >
            {getTimeRangeLabel(language, range)}
          </button>
        ))}
      </div>

      {primaryError && (
        <div role="alert" className={styles.errorBanner}>
          {primaryError.message}
        </div>
      )}

      {/* Destacados #1: Canción y Artista */}
      {(numberOneTrack || numberOneArtist) && (
        <section className={styles.spotlights} aria-label={localize(language, 'Número uno del período', 'Top-ranked this period')}>
          {numberOneTrack && (
            <article className={styles.spotlightCard}>
              <a
                href={numberOneTrack.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={localize(language, `Abrir ${numberOneTrack.name} en Spotify`, `Open ${numberOneTrack.name} on Spotify`)}
              >
                <CoverImage
                  src={numberOneTrack.albumImageUrl}
                  alt={localize(language, `Portada de ${numberOneTrack.albumName}`, `Cover art for ${numberOneTrack.albumName}`)}
                  size={104}
                />

              </a>
              <div className={styles.spotlightBody}>
                <span className={styles.spotlightBadge}>{localize(language, '#1 Canción', '#1 Track')}</span>
                <h2 className={styles.spotlightTitle}>
                  <a href={numberOneTrack.spotifyUrl} target="_blank" rel="noopener noreferrer">
                    {numberOneTrack.name}
                  </a>
                </h2>
                <p className={styles.spotlightMeta}>
                  {numberOneTrack.artists.map((a) => a.name).join(', ')}
                </p>
              </div>
            </article>
          )}

          {numberOneArtist && (
            <article className={styles.spotlightCard}>
              <a
                href={numberOneArtist.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={localize(language, `Abrir ${numberOneArtist.name} en Spotify`, `Open ${numberOneArtist.name} on Spotify`)}
              >
                <CoverImage
                  src={numberOneArtist.imageUrl}
                  alt={localize(language, `Foto de ${numberOneArtist.name}`, `Photo of ${numberOneArtist.name}`)}
                  size={104}
                />
              </a>
              <div className={styles.spotlightBody}>
                <span className={styles.spotlightBadge}>{localize(language, '#1 Artista', '#1 Artist')}</span>
                <h2 className={styles.spotlightTitle}>
                  <a href={numberOneArtist.spotifyUrl} target="_blank" rel="noopener noreferrer">
                    {numberOneArtist.name}
                  </a>
                </h2>
                <p className={styles.spotlightMeta}>{localize(language, 'Artista más escuchado del período', 'Most-listened artist this period')}</p>
              </div>
            </article>
          )}
        </section>

      )}

      {/* Grid de Top 5 */}
      <div className={styles.rankingsGrid}>
        {/* Top 5 Canciones */}
        <section className={styles.panel} aria-labelledby="top-tracks-heading">
          <h2 id="top-tracks-heading" className={styles.panelTitle}>
            {localize(language, 'Top 5 Canciones', 'Top 5 Tracks')}
          </h2>
          {topTracksQuery.isLoading ? (
            <p className={styles.loadingText}>{localize(language, 'Cargando canciones...', 'Loading tracks...')}</p>
          ) : top5Tracks.length === 0 ? (
            <EmptyState
              title={localize(language, 'Sin canciones suficientes', 'Not enough tracks')}
              description={localize(language, 'Todavía no hay datos suficientes en este período para mostrar tu Top 5.', 'There is not enough data in this period to show your Top 5 yet.')}
            />
          ) : (
            <ol className={styles.rankList}>
              {top5Tracks.map((track) => (
                <li key={track.id} className={styles.rankItem}>
                  <span className={styles.rankNumber}>{track.rank}</span>
                  <a
                    href={track.spotifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={localize(language, `Abrir ${track.name} en Spotify`, `Open ${track.name} on Spotify`)}
                  >
                    <CoverImage
                      src={track.albumImageUrl}
                      alt={localize(language, `Portada de ${track.albumName}`, `Cover art for ${track.albumName}`)}
                      size={52}
                    />
                  </a>
                  <div className={styles.itemInfo}>
                    <a
                      href={track.spotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.itemTitle}
                    >
                      {track.name}
                    </a>
                    <span className={styles.itemSubtitle}>
                      {track.artists.map((a) => a.name).join(', ')}
                    </span>
                   <button
                     type="button"
                     className={styles.tab}
                     onClick={() => addToWorklist(track)}
                     disabled={worklistTracks.length >= MAX_WORKLIST_TRACKS || worklistTracks.some((item) => item.uri === track.uri)}
                   >
                     {worklistTracks.some((item) => item.uri === track.uri) ? localize(language, 'Agregada', 'Added') : localize(language, 'Agregar', 'Add')}
                   </button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Top 5 Artistas */}
        <section className={styles.panel} aria-labelledby="top-artists-heading">
          <h2 id="top-artists-heading" className={styles.panelTitle}>
            {localize(language, 'Top 5 Artistas', 'Top 5 Artists')}
          </h2>
          {topArtistsQuery.isLoading ? (
            <p className={styles.loadingText}>{localize(language, 'Cargando artistas...', 'Loading artists...')}</p>
          ) : top5Artists.length === 0 ? (
            <EmptyState
              title={localize(language, 'Sin artistas suficientes', 'Not enough artists')}
              description={localize(language, 'Todavía no hay datos suficientes en este período para mostrar tus artistas.', 'There is not enough data in this period to show your artists yet.')}
            />
          ) : (
            <ol className={styles.rankList}>
              {top5Artists.map((artist) => (
                <li key={artist.id} className={styles.rankItem}>
                  <span className={styles.rankNumber}>{artist.rank}</span>
                  <a
                    href={artist.spotifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={localize(language, `Abrir ${artist.name} en Spotify`, `Open ${artist.name} on Spotify`)}
                  >
                    <CoverImage
                      src={artist.imageUrl}
                      alt={localize(language, `Foto de ${artist.name}`, `Photo of ${artist.name}`)}
                      size={52}
                    />
                  </a>
                  <div className={styles.itemInfo}>
                    <a
                      href={artist.spotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.itemTitle}
                    >
                      {artist.name}
                    </a>
                    <span className={styles.itemSubtitle}>{localize(language, 'Artista en Spotify', 'Artist on Spotify')}</span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Top 5 Álbumes (Módulo desactivable) */}
        {albumsModuleActive && (
          <section className={styles.panel} aria-labelledby="top-albums-heading">
            <h2 id="top-albums-heading" className={styles.panelTitle}>
              {localize(language, 'Top 5 Álbumes', 'Top 5 Albums')}
            </h2>
            <p className={styles.disclaimer}>
              {localize(language, 'Calculado según la presencia de canciones en tu Top 50 del período; no representa reproducciones totales.', 'Calculated from tracks in your Top 50 for this period; it does not represent total plays.')}
            </p>
            {topTracksQuery.isLoading ? (
              <p className={styles.loadingText}>{localize(language, 'Calculando álbumes...', 'Calculating albums...')}</p>
            ) : top5Albums.length === 0 ? (
              <EmptyState
                title={localize(language, 'Sin álbumes para agrupar', 'No albums to group')}
                description={localize(language, 'No hay canciones en este período para agrupar por álbum.', 'There are no tracks in this period to group by album.')}
              />
            ) : (
              <ol className={styles.rankList}>
                {top5Albums.map((album, idx) => (
                  <li key={album.id} className={styles.rankItem}>
                    <span className={styles.rankNumber}>{idx + 1}</span>
                    <a
                      href={album.spotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={localize(language, `Abrir álbum ${album.name} en Spotify`, `Open ${album.name} album on Spotify`)}
                    >
                      <CoverImage
                        src={album.imageUrl}
                        alt={localize(language, `Portada de ${album.name}`, `Cover art for ${album.name}`)}
                        size={52}
                      />
                    </a>
                    <div className={styles.itemInfo}>
                      <a
                        href={album.spotifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.itemTitle}
                      >
                        {album.name}
                      </a>
                      <span className={styles.itemSubtitle}>
                        {album.artistsLabel} · {album.trackCount}{' '}
                        {album.trackCount === 1 ? localize(language, 'canción', 'track') : localize(language, 'canciones', 'tracks')} {localize(language, 'en Top 50', 'in Top 50')}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </div>

      <AnalyticsPanel onAdd={addToWorklist} />

      {/* Sección independiente: Reproducciones recientes */}
      <section className={styles.recentSection} aria-labelledby="recent-heading">
        <div className={styles.recentHeader}>
          <div>
            <h2 id="recent-heading" className={styles.panelTitle}>
              {localize(language, 'Reproducciones recientes', 'Recently played')}
            </h2>
            <p className={styles.panelSubtitle}>
              {localize(language, 'Últimas canciones escuchadas (independiente del selector de período).', 'Recently played tracks (independent of the period selector).')}
            </p>
          </div>
          <SpotifyAttribution contextText="Escuchado en" contextTextEn="Played on" />
        </div>

        {recentlyPlayedQuery.error && (
          <div role="alert" className={styles.errorBanner}>
            {(recentlyPlayedQuery.error as SpotifyApiError).message}
          </div>
        )}

        {recentlyPlayedQuery.isLoading ? (
          <p className={styles.loadingText}>{localize(language, 'Cargando historial reciente...', 'Loading recent history...')}</p>
        ) : (recentlyPlayedQuery.data ?? []).length === 0 ? (
          <EmptyState
            title={localize(language, 'Sin reproducciones recientes', 'No recent plays')}
            description={localize(language, 'No se registraron reproducciones recientes en tu cuenta.', 'No recent plays were found on your account.')}
          />
        ) : (
          <ul className={styles.recentList}>
            {(recentlyPlayedQuery.data ?? []).map((item, idx) => (
              <li key={`${item.track.id}-${item.playedAt}-${idx}`} className={styles.recentItem}>
                <a
                  href={item.track.spotifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={localize(language, `Abrir ${item.track.name} en Spotify`, `Open ${item.track.name} on Spotify`)}
                >
                  <CoverImage
                    src={item.track.albumImageUrl}
                    alt={localize(language, `Portada de ${item.track.albumName}`, `Cover art for ${item.track.albumName}`)}
                    size={48}
                  />
                </a>
                <div className={styles.itemInfo}>
                  <a
                    href={item.track.spotifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.itemTitle}
                  >
                    {item.track.name}
                  </a>
                  <span className={styles.itemSubtitle}>
                    {item.track.artists.map((a) => a.name).join(', ')}
                  </span>
                </div>
                <time className={styles.playedAt} dateTime={item.playedAt}>
                  {new Date(item.playedAt).toLocaleString('es-AR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </time>
                 <button
                   type="button"
                   className={styles.tab}
                   onClick={() => addToWorklist({ ...item.track, rank: worklistTracks.length + 1 })}
                   disabled={worklistTracks.length >= MAX_WORKLIST_TRACKS || worklistTracks.some((track) => track.uri === item.track.uri)}
                 >
                  {worklistTracks.some((track) => track.uri === item.track.uri) ? localize(language, 'Agregada', 'Added') : localize(language, 'Agregar', 'Add')}
                 </button>
              </li>
            ))}
          </ul>
        )}
      </section>
        </>
      ) : (
        <div className={styles.creatorSection}>
          <PlaylistCreator
            tracks={allTracks}
            worklistTracks={worklistTracks}
            timeRange={timeRange}
            onAddToWorklist={addToWorklist}
            onRemoveFromWorklist={removeFromWorklist}
            onClearWorklist={() => setWorklistTracks([])}
            selectedWorklistUris={new Set(worklistTracks.map((track) => track.uri))}
            worklistOnly
            disabled={topTracksQuery.isLoading || allTracks.length === 0}
          />
        </div>
      )}
    </main>
  );
};
