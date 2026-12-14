import React, { useMemo, useState } from 'react';
import { SpotifyApiError } from '../spotify/errors';
import { TimeRange } from '../spotify/types';
import { PlaylistCreator } from '../playlist/PlaylistCreator';
import { TIME_RANGE_LABELS } from '../shared/constants';
import { CoverImage } from '../shared/CoverImage';
import { EmptyState } from '../shared/EmptyState';
import { SpotifyAttribution } from '../shared/SpotifyAttribution';
import { computeTopAlbumsFromTracks, isTopAlbumsEnabled } from './topAlbumsModule';
import { useRecentlyPlayed, useTopArtists, useTopTracks } from './useStatsQueries';
import styles from './DashboardPage.module.css';

const TIME_RANGES: TimeRange[] = ['short_term', 'medium_term', 'long_term'];

export const DashboardPage: React.FC = () => {
  const [timeRange, setTimeRange] = useState<TimeRange>('medium_term');

  const topTracksQuery = useTopTracks(timeRange);
  const topArtistsQuery = useTopArtists(timeRange);
  const recentlyPlayedQuery = useRecentlyPlayed();

  const allTracks = topTracksQuery.data ?? [];
  const allArtists = topArtistsQuery.data ?? [];

  const top5Tracks = allTracks.slice(0, 5);
  const top5Artists = allArtists.slice(0, 5);
  const numberOneTrack = top5Tracks[0] ?? null;
  const numberOneArtist = top5Artists[0] ?? null;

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
          <h1 className={styles.pageTitle}>Tu panorama musical</h1>
          <p className={styles.pageSubtitle}>
            Explorá tus favoritos por período y armá playlists privadas al instante.
          </p>
        </div>
        <SpotifyAttribution />
      </div>

      {/* Selector de período */}
      <div className={styles.tabs} role="tablist" aria-label="Período de tiempo">
        {TIME_RANGES.map((range) => (
          <button
            key={range}
            type="button"
            role="tab"
            aria-selected={timeRange === range}
            className={`${styles.tab} ${timeRange === range ? styles.tabActive : ''}`}
            onClick={() => setTimeRange(range)}
          >
            {TIME_RANGE_LABELS[range]}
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
        <section className={styles.spotlights} aria-label="Número uno del período">
          {numberOneTrack && (
            <article className={styles.spotlightCard}>
              <a
                href={numberOneTrack.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Abrir ${numberOneTrack.name} en Spotify`}
              >
                <CoverImage
                  src={numberOneTrack.albumImageUrl}
                  alt={`Portada de ${numberOneTrack.albumName}`}
                  size={104}
                />
              </a>
              <div className={styles.spotlightBody}>
                <span className={styles.spotlightBadge}>#1 Canción</span>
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
                aria-label={`Abrir ${numberOneArtist.name} en Spotify`}
              >
                <CoverImage
                  src={numberOneArtist.imageUrl}
                  alt={`Foto de ${numberOneArtist.name}`}
                  size={104}
                />
              </a>
              <div className={styles.spotlightBody}>
                <span className={styles.spotlightBadge}>#1 Artista</span>
                <h2 className={styles.spotlightTitle}>
                  <a href={numberOneArtist.spotifyUrl} target="_blank" rel="noopener noreferrer">
                    {numberOneArtist.name}
                  </a>
                </h2>
                <p className={styles.spotlightMeta}>Artista más escuchado del período</p>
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
            Top 5 Canciones
          </h2>
          {topTracksQuery.isLoading ? (
            <p className={styles.loadingText}>Cargando canciones...</p>
          ) : top5Tracks.length === 0 ? (
            <EmptyState
              title="Sin canciones suficientes"
              description="Todavía no hay datos suficientes en este período para mostrar tu Top 5."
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
                    aria-label={`Abrir ${track.name} en Spotify`}
                  >
                    <CoverImage
                      src={track.albumImageUrl}
                      alt={`Portada de ${track.albumName}`}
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
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Top 5 Artistas */}
        <section className={styles.panel} aria-labelledby="top-artists-heading">
          <h2 id="top-artists-heading" className={styles.panelTitle}>
            Top 5 Artistas
          </h2>
          {topArtistsQuery.isLoading ? (
            <p className={styles.loadingText}>Cargando artistas...</p>
          ) : top5Artists.length === 0 ? (
            <EmptyState
              title="Sin artistas suficientes"
              description="Todavía no hay datos suficientes en este período para mostrar tus artistas."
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
                    aria-label={`Abrir ${artist.name} en Spotify`}
                  >
                    <CoverImage
                      src={artist.imageUrl}
                      alt={`Foto de ${artist.name}`}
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
                    <span className={styles.itemSubtitle}>Artista en Spotify</span>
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
              Top 5 Álbumes
            </h2>
            <p className={styles.disclaimer}>
              Calculado según la presencia de canciones en tu Top 50 del período; no representa reproducciones totales.
            </p>
            {topTracksQuery.isLoading ? (
              <p className={styles.loadingText}>Calculando álbumes...</p>
            ) : top5Albums.length === 0 ? (
              <EmptyState
                title="Sin álbumes para agrupar"
                description="No hay canciones en este período para agrupar por álbum."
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
                      aria-label={`Abrir álbum ${album.name} en Spotify`}
                    >
                      <CoverImage
                        src={album.imageUrl}
                        alt={`Portada de ${album.name}`}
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
                        {album.trackCount === 1 ? 'canción' : 'canciones'} en Top 50
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </div>

      {/* Generador de Playlist Privada */}
      <div className={styles.creatorSection}>
        <PlaylistCreator
          tracks={allTracks}
          timeRange={timeRange}
          disabled={topTracksQuery.isLoading || allTracks.length === 0}
        />
      </div>

      {/* Sección independiente: Reproducciones recientes */}
      <section className={styles.recentSection} aria-labelledby="recent-heading">
        <div className={styles.recentHeader}>
          <div>
            <h2 id="recent-heading" className={styles.panelTitle}>
              Reproducciones recientes
            </h2>
            <p className={styles.panelSubtitle}>
              Últimas canciones escuchadas (independiente del selector de período).
            </p>
          </div>
          <SpotifyAttribution contextText="Escuchado en" />
        </div>

        {recentlyPlayedQuery.error && (
          <div role="alert" className={styles.errorBanner}>
            {(recentlyPlayedQuery.error as SpotifyApiError).message}
          </div>
        )}

        {recentlyPlayedQuery.isLoading ? (
          <p className={styles.loadingText}>Cargando historial reciente...</p>
        ) : (recentlyPlayedQuery.data ?? []).length === 0 ? (
          <EmptyState
            title="Sin reproducciones recientes"
            description="No se registraron reproducciones recientes en tu cuenta."
          />
        ) : (
          <ul className={styles.recentList}>
            {(recentlyPlayedQuery.data ?? []).map((item, idx) => (
              <li key={`${item.track.id}-${item.playedAt}-${idx}`} className={styles.recentItem}>
                <a
                  href={item.track.spotifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Abrir ${item.track.name} en Spotify`}
                >
                  <CoverImage
                    src={item.track.albumImageUrl}
                    alt={`Portada de ${item.track.albumName}`}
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
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
};
