import React, { useEffect, useState } from 'react';
import { CreatedPlaylistResult, TimeRange, TrackItem } from '../spotify/types';
import { MAX_TOP_TRACKS, MAX_WORKLIST_TRACKS } from '../shared/constants';
import { CoverImage } from '../shared/CoverImage';
import { getTimeRangeLabel, localize, useLanguage } from '../shared/useLanguage';
import {
  createPlaylistFormSchema,
  createPrivateTopPlaylist,
  fetchTopRepeatedTracksAcrossPlaylists,
  PlaylistCreationError,
} from './playlistService';
import { PlaylistPreviewModal } from './PlaylistPreviewModal';
import { useTrackSearch } from '../search/useTrackSearch';
import styles from './PlaylistCreator.module.css';

type PlaylistSourceMode = 'top_period' | 'worklist' | 'repeated_playlists';

interface PlaylistCreatorProps {
  tracks: TrackItem[];
  worklistTracks?: TrackItem[];
  timeRange: TimeRange;
  onAddToWorklist?: (track: TrackItem) => void;
  onRemoveFromWorklist?: (trackUri: string) => void;
  onClearWorklist?: () => void;
  selectedWorklistUris?: Set<string>;
  worklistOnly?: boolean;
  disabled?: boolean;
}

export const PlaylistCreator: React.FC<PlaylistCreatorProps> = ({
  tracks,
  worklistTracks = [],
  timeRange,
  onAddToWorklist,
  onRemoveFromWorklist,
  onClearWorklist,
  selectedWorklistUris = new Set<string>(),
  worklistOnly = false,
  disabled = false,
}) => {
  const language = useLanguage();
  const text = (spanish: string, english: string) => localize(language, spanish, english);
  const [sourceMode, setSourceMode] = useState<PlaylistSourceMode>(
    worklistOnly ? 'worklist' : 'top_period'
  );

  // Estado para el análisis de playlists repetidas
  const [repeatedTracks, setRepeatedTracks] = useState<TrackItem[] | null>(null);
  const [scannedPlaylistsCount, setScannedPlaylistsCount] = useState<number>(0);
  const [isScanningPlaylists, setIsScanningPlaylists] = useState(false);
  const [scanProgress, setScanProgress] = useState<string | null>(null);

  const activeSourceTracks =
    sourceMode === 'top_period' ? tracks : sourceMode === 'worklist' ? worklistTracks : repeatedTracks ?? [];
  const maxAvailable =
    sourceMode === 'top_period'
      ? Math.min(MAX_TOP_TRACKS, activeSourceTracks.length)
      : sourceMode === 'worklist'
      ? Math.min(MAX_WORKLIST_TRACKS, activeSourceTracks.length)
      : Math.min(200, activeSourceTracks.length);

  const [name, setName] = useState(
    `${text('Mis Top', 'My Top')} ${Math.min(15, maxAvailable || 15)} — ${getTimeRangeLabel(language, timeRange)}`
  );
  const [description, setDescription] = useState(
    text(`Generada con VibeDeck según mi historial (${getTimeRangeLabel(language, timeRange)}).`, `Generated with VibeDeck based on my listening history (${getTimeRangeLabel(language, timeRange)}).`)
  );
  const [trackCount, setTrackCount] = useState<number>(Math.min(15, maxAvailable || 15));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<CreatedPlaylistResult | null>(null);

  // Estado del modal de previsualización
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewTracks, setPreviewTracks] = useState<TrackItem[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchPage, setSearchPage] = useState(0);
  const trackSearch = useTrackSearch(searchQuery, searchPage);

  useEffect(() => {
    if (sourceMode === 'top_period') {
      const count = Math.min(trackCount > MAX_TOP_TRACKS ? 15 : trackCount || 15, maxAvailable || 15);
      setTrackCount(count);
      setName(`${text('Mis Top', 'My Top')} ${count} — ${getTimeRangeLabel(language, timeRange)}`);
      setDescription(text(`Generada con VibeDeck según mi historial (${getTimeRangeLabel(language, timeRange)}).`, `Generated with VibeDeck based on my listening history (${getTimeRangeLabel(language, timeRange)}).`));
    } else if (sourceMode === 'worklist') {
      const count = Math.min(MAX_WORKLIST_TRACKS, maxAvailable || MAX_WORKLIST_TRACKS);
      setTrackCount(count);
      setName(text(`Nueva playlist — ${count} canciones`, `New playlist — ${count} tracks`));
      setDescription(text('Playlist privada creada con mi lista de trabajo en VibeDeck.', 'Private playlist created from my VibeDeck worklist.'));
    } else {
      const count = Math.min(200, maxAvailable || 200);
      setTrackCount(count);
      setName(text(`Top ${count} Más Repetidas en mis Playlists`, `Top ${count} Most Repeated in My Playlists`));
      setDescription(
        text('Las canciones que más se repiten entre mis playlists de Spotify, generada con VibeDeck.', 'The tracks that appear most often across my Spotify playlists, generated with VibeDeck.')
      );
    }
    setCreatedResult(null);
    setFormError(null);
  }, [sourceMode, timeRange, maxAvailable, worklistOnly]);

  const handleScanPlaylists = async () => {
    if (isScanningPlaylists) return;
    setFormError(null);
    setCreatedResult(null);
    setIsScanningPlaylists(true);
    setScanProgress(text('Leyendo tus playlists...', 'Reading your playlists...'));

    try {
      const result = await fetchTopRepeatedTracksAcrossPlaylists(undefined, (scanned, total) => {
        setScanProgress(text(`Analizando playlist ${scanned} de ${total}...`, `Analyzing playlist ${scanned} of ${total}...`));
      });
      setRepeatedTracks(result.tracks);
      setScannedPlaylistsCount(result.scannedPlaylists);
      if (result.tracks.length === 0) {
        setFormError(text('No se encontraron canciones válidas en tus playlists.', 'No valid tracks were found in your playlists.'));
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : text('No se pudieron analizar tus playlists en este momento.', 'Your playlists could not be analyzed right now.')
      );
    } finally {
      setIsScanningPlaylists(false);
      setScanProgress(null);
    }
  };

  const handleSearch = () => {
    setSearchPage(0);
    setSearchQuery(searchInput.trim());
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (searchInput.trim().length >= 2) handleSearch();
  };

  const handleSelectMode = async (mode: PlaylistSourceMode) => {
    setSourceMode(mode);
    if (mode === 'repeated_playlists' && repeatedTracks === null && !isScanningPlaylists) {
      await handleScanPlaylists();
    }
  };

  const isDisabled =
    (sourceMode === 'top_period' && disabled) ||
    maxAvailable === 0 ||
    isSubmitting ||
    isScanningPlaylists;

  // Abre el modal con todas las canciones que se van a agregar antes de crear
  const handleOpenPreview = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisabled) return;

    setFormError(null);
    setCreatedResult(null);

    const validation = createPlaylistFormSchema.safeParse({
      name,
      description,
      trackCount: Number(trackCount),
    });

    if (!validation.success) {
      const firstError = Object.values(validation.error.flatten().fieldErrors).flat()[0];
      setFormError(typeof firstError === 'string' ? firstError : text('Revisá los datos del formulario.', 'Check the form details.'));
      return;
    }

    if (validation.data.trackCount > maxAvailable) {
      setFormError(text(`Solo hay ${maxAvailable} canciones disponibles en esta selección.`, `Only ${maxAvailable} tracks are available in this selection.`));
      return;
    }

    const tracksToPreview = activeSourceTracks.slice(0, validation.data.trackCount);
    setPreviewTracks(tracksToPreview);
    setIsPreviewOpen(true);
  };

  // Confirma desde el modal y crea la playlist privada en Spotify
  const handleConfirmCreate = async (confirmedTracks: TrackItem[]) => {
    if (confirmedTracks.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    setFormError(null);

    try {
      const result = await createPrivateTopPlaylist(
        {
          name,
          description,
          trackCount: confirmedTracks.length,
        },
        confirmedTracks,
        sourceMode === 'top_period'
          ? { timeRange, sourceLabel: getTimeRangeLabel(language, timeRange) }
          : { sourceLabel: text(`Top repetidas (${scannedPlaylistsCount} playlists analizadas)`, `Most repeated (${scannedPlaylistsCount} playlists analyzed)`) }
      );
      setCreatedResult(result);
      setIsPreviewOpen(false);
    } catch (err) {
      setIsPreviewOpen(false);
      if (err instanceof PlaylistCreationError) {
        setFormError(err.message);
      } else if (err instanceof Error) {
        setFormError(err.message);
      } else {
        setFormError(text('No se pudo crear la playlist.', 'The playlist could not be created.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      className={styles.card}
      aria-labelledby="playlist-creator-heading"
      aria-busy={isScanningPlaylists}
    >
      {isScanningPlaylists && (
        <div className={styles.loadingOverlay} role="status" aria-live="polite">
          <div className={styles.spinner} aria-hidden="true" />
          <span className={styles.loadingText}>
            {scanProgress ?? text('Analizando tus playlists...', 'Analyzing your playlists...')}
          </span>
        </div>
      )}

      <div className={styles.header}>
        <div>
          <span className={styles.badge}>{text('Privada', 'Private')}</span>
          <h2 id="playlist-creator-heading" className={styles.title}>
            {text('Guardar como Playlist', 'Save as Playlist')}
          </h2>
        </div>

        {/* Selector de origen */}
        <div className={styles.modeSwitch} role="group" aria-label={text('Origen de las canciones', 'Track source')}>
          <button
            type="button"
            className={`${styles.modeBtn} ${sourceMode === 'worklist' ? styles.modeBtnActive : ''}`}
            onClick={() => handleSelectMode('worklist')}
            disabled={isSubmitting || isScanningPlaylists}
          >
            {text('Nueva playlist', 'New playlist')} ({worklistTracks.length})
          </button>
          <button
            type="button"
            className={`${styles.modeBtn} ${sourceMode === 'top_period' ? styles.modeBtnActive : ''}`}
            onClick={() => handleSelectMode('top_period')}
            disabled={isSubmitting || isScanningPlaylists}
          >
            {text('Top del período', 'Top tracks')} ({getTimeRangeLabel(language, timeRange)})
          </button>
          <button
            type="button"
            className={`${styles.modeBtn} ${
              sourceMode === 'repeated_playlists' ? styles.modeBtnActive : ''
            }`}
            onClick={() => handleSelectMode('repeated_playlists')}
            disabled={isSubmitting || isScanningPlaylists}
          >
            {text('Más repetidas en mis playlists', 'Most repeated in my playlists')}
          </button>
        </div>

        {sourceMode === 'top_period' ? (
          <p className={styles.subtitle}>
            {text(`Toma las primeras N canciones del ranking activo (${maxAvailable} disponibles). Vas a poder revisarlas en una vista previa antes de crear la playlist.`, `Use the first N tracks from the active ranking (${maxAvailable} available). You can review them before creating the playlist.`)}
          </p>
        ) : sourceMode === 'worklist' ? (
          <p className={styles.subtitle}>
            {text('Usa las canciones seleccionadas y ordenadas manualmente en tu lista de trabajo.', 'Use the tracks selected and manually ordered in your worklist.')}
          </p>
        ) : (
          <div className={styles.scanRow}>
            <p className={styles.subtitle}>
              {isScanningPlaylists
                ? scanProgress ?? 'Analizando tus playlists...'
                : repeatedTracks !== null
                ? text(`Se analizaron ${scannedPlaylistsCount} playlists y se encontraron ${repeatedTracks.length} canciones únicas ordenadas por repetición.`, `${scannedPlaylistsCount} playlists analyzed; ${repeatedTracks.length} unique tracks found, sorted by frequency.`)
                : text('Analiza todas tus playlists para detectar las 200 canciones que más veces aparecen.', 'Analyze all your playlists to find the 200 tracks that appear most often.')}
            </p>
            {!isScanningPlaylists && (
              <button
                type="button"
                className={styles.rescanBtn}
                onClick={handleScanPlaylists}
                disabled={isSubmitting}
              >
                {repeatedTracks === null ? text('Analizar mis playlists', 'Analyze my playlists') : text('Volver a analizar', 'Scan again')}
              </button>
            )}
          </div>
        )}
      </div>

      {sourceMode === 'worklist' && (
        <section className={styles.worklistSection} aria-labelledby="playlist-worklist-heading">
          <div className={styles.worklistHeader}>
            <h3 id="playlist-worklist-heading" className={styles.worklistTitle}>
              {text('Canciones de la playlist', 'Playlist tracks')} ({worklistTracks.length}/{MAX_WORKLIST_TRACKS})
            </h3>
            {worklistTracks.length > 0 && onClearWorklist && (
              <button
                type="button"
                className={styles.rescanBtn}
                onClick={onClearWorklist}
                disabled={isSubmitting}
              >
                {text('Vaciar playlist', 'Clear playlist')}
              </button>
            )}
          </div>
          {worklistTracks.length === 0 ? (
            <p className={styles.subtitle}>{text('Agregá canciones desde la búsqueda o desde tus estadísticas.', 'Add tracks using search or from your stats.')}</p>
          ) : (
            <ol className={styles.worklistList}>
              {worklistTracks.map((track, index) => (
                <li key={track.uri} className={styles.worklistItem}>
                  <span className={styles.rankNumber}>{index + 1}</span>
                  <CoverImage src={track.albumImageUrl} alt={`Portada de ${track.albumName}`} size={44} />
                  <div className={styles.worklistTrackInfo}>
                    <strong>{track.name}</strong>
                    <span>{track.artists.map((artist) => artist.name).join(', ')}</span>
                  </div>
                  {onRemoveFromWorklist && (
                    <button
                      type="button"
                      className={styles.removeBtn}
                      onClick={() => onRemoveFromWorklist(track.uri)}
                      disabled={isSubmitting}
                      aria-label={text(`Quitar ${track.name} de la playlist`, `Remove ${track.name} from the playlist`)}
                    >
                      {text('Quitar', 'Remove')}
                    </button>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      <form onSubmit={handleOpenPreview} className={styles.form} noValidate>
        <div className={styles.fieldRow}>
          <label className={styles.label} htmlFor="pl-name">
            {text('Nombre de la playlist', 'Playlist name')}
          </label>
          <input
            id="pl-name"
            type="text"
            className={styles.input}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isDisabled}
            maxLength={100}
            required
          />
        </div>

        <div className={styles.splitRow}>
          {sourceMode !== 'worklist' && <div className={styles.fieldRow}>
            <label className={styles.label} htmlFor="pl-count">
              {text('Cantidad de canciones', 'Number of tracks')} (1–{maxAvailable || (sourceMode === 'top_period' ? MAX_TOP_TRACKS : 200)})
            </label>
            <input
              id="pl-count"
              type="number"
              className={styles.input}
              min={1}
              max={maxAvailable || (sourceMode === 'repeated_playlists' ? 200 : MAX_TOP_TRACKS)}
              value={trackCount}
              onChange={(e) => setTrackCount(Number(e.target.value))}
              disabled={isDisabled}
              required
            />
          </div>}

          <div className={styles.fieldRow}>
            <label className={styles.label} htmlFor="pl-desc">
              {text('Descripción (opcional)', 'Description (optional)')}
            </label>
            <input
              id="pl-desc"
              type="text"
              className={styles.input}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isDisabled}
              maxLength={260}
            />
          </div>
        </div>

        {sourceMode === 'worklist' && onAddToWorklist && (
          <section className={styles.searchSection} aria-labelledby="playlist-search-heading">
            <h3 id="playlist-search-heading" className={styles.searchTitle}>{text('Buscar temas para la playlist', 'Search tracks for your playlist')}</h3>
            <div className={styles.searchForm}>
              <input
                className={styles.input}
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={text('Canción o artista', 'Track or artist')}
                aria-label={text('Buscar temas', 'Search tracks')}
              />
              <button type="button" className={styles.searchBtn} onClick={handleSearch} disabled={searchInput.trim().length < 2}>
                {text('Buscar temas', 'Search')}
              </button>
            </div>
            {trackSearch.isLoading && <p className={styles.subtitle}>{text('Buscando temas...', 'Searching...')}</p>}
            {trackSearch.error && <p className={styles.errorBox}>{text('No se pudo realizar la búsqueda.', 'Search failed.')}</p>}
            {trackSearch.data && (
              <>
                <ul className={styles.searchResults}>
                  {trackSearch.data.tracks.map((track) => (
                    <li key={track.uri} className={styles.searchResult}>
                      <div className={styles.searchTrackInfo}>
                        <strong>{track.name}</strong>
                        <span>{track.artists.map((artist) => artist.name).join(', ')}</span>
                      </div>
                      <button type="button" className={styles.addBtn} onClick={() => onAddToWorklist(track)} disabled={selectedWorklistUris.has(track.uri) || selectedWorklistUris.size >= MAX_WORKLIST_TRACKS}>
                        {selectedWorklistUris.has(track.uri) ? text('Agregado', 'Added') : text('Agregar', 'Add')}
                      </button>
                    </li>
                  ))}
                </ul>
                <div className={styles.searchPagination}>
                  <button type="button" className={styles.rescanBtn} disabled={searchPage === 0} onClick={() => setSearchPage((page) => page - 1)}>{text('Anterior', 'Previous')}</button>
                  <span className={styles.subtitle}>{text('Página', 'Page')} {searchPage + 1}</span>
                  <button type="button" className={styles.rescanBtn} disabled={(searchPage + 1) * 10 >= trackSearch.data.total} onClick={() => setSearchPage((page) => page + 1)}>{text('Siguiente', 'Next')}</button>
                </div>
              </>
            )}
          </section>
        )}

        {formError && (
          <div role="alert" className={styles.errorBox}>
            {formError}
          </div>
        )}

        <button type="submit" className={styles.submitBtn} disabled={isDisabled}>
          {isSubmitting
            ? text('Creando playlist...', 'Creating playlist...')
            : text('Previsualizar canciones y crear playlist', 'Preview tracks and create playlist')}
        </button>
      </form>

      <PlaylistPreviewModal
        isOpen={isPreviewOpen}
        playlistName={name}
        playlistDescription={description}
        initialTracks={previewTracks}
        isSubmitting={isSubmitting}
        onClose={() => setIsPreviewOpen(false)}
        onConfirm={handleConfirmCreate}
      />

      {createdResult && (
        <div className={styles.resultCard} role="status">
          <a
            href={createdResult.spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.resultCoverLink}
            aria-label={`Abrir ${createdResult.name} en Spotify`}
          >
            <CoverImage
              src={createdResult.imageUrl}
              alt={`Portada de ${createdResult.name}`}
              size={84}
            />
          </a>
          <div className={styles.resultInfo}>
            <span className={styles.resultTag}>{text('Playlist privada creada', 'Private playlist created')}</span>
            <h3 className={styles.resultName}>{createdResult.name}</h3>
            <p className={styles.resultMeta}>
              {text('Origen:', 'Source:')}{' '}
              <strong>
                {createdResult.sourceLabel ??
                  (createdResult.timeRange ? getTimeRangeLabel(language, createdResult.timeRange) : '')}
              </strong>{' '}
              · <strong>{createdResult.trackCount}</strong> {text('canciones', 'tracks')}
            </p>
            <a
              href={createdResult.spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.openSpotifyLink}
            >
              {text('Abrir en Spotify ↗', 'Open in Spotify ↗')}
            </a>
          </div>
        </div>
      )}
    </section>
  );
};