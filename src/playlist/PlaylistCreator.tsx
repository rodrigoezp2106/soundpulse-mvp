import React, { useEffect, useState } from 'react';
import { CreatedPlaylistResult, TimeRange, TrackItem } from '../spotify/types';
import { TIME_RANGE_LABELS } from '../shared/constants';
import { CoverImage } from '../shared/CoverImage';
import {
  createPlaylistFormSchema,
  createPrivateTopPlaylist,
  fetchTopRepeatedTracksAcrossPlaylists,
  PlaylistCreationError,
} from './playlistService';
import { PlaylistPreviewModal } from './PlaylistPreviewModal';
import styles from './PlaylistCreator.module.css';

type PlaylistSourceMode = 'top_period' | 'repeated_playlists';

interface PlaylistCreatorProps {
  tracks: TrackItem[];
  timeRange: TimeRange;
  disabled?: boolean;
}

export const PlaylistCreator: React.FC<PlaylistCreatorProps> = ({
  tracks,
  timeRange,
  disabled = false,
}) => {
  const [sourceMode, setSourceMode] = useState<PlaylistSourceMode>('top_period');

  // Estado para el análisis de playlists repetidas
  const [repeatedTracks, setRepeatedTracks] = useState<TrackItem[] | null>(null);
  const [scannedPlaylistsCount, setScannedPlaylistsCount] = useState<number>(0);
  const [isScanningPlaylists, setIsScanningPlaylists] = useState(false);
  const [scanProgress, setScanProgress] = useState<string | null>(null);

  const activeSourceTracks = sourceMode === 'top_period' ? tracks : repeatedTracks ?? [];
  const maxAvailable =
    sourceMode === 'top_period'
      ? Math.min(50, activeSourceTracks.length)
      : Math.min(200, activeSourceTracks.length);

  const [name, setName] = useState(
    `Mis Top ${Math.min(15, maxAvailable || 15)} — ${TIME_RANGE_LABELS[timeRange]}`
  );
  const [description, setDescription] = useState(
    `Generada con VibeDeck según mi historial (${TIME_RANGE_LABELS[timeRange]}).`
  );
  const [trackCount, setTrackCount] = useState<number>(Math.min(15, maxAvailable || 15));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<CreatedPlaylistResult | null>(null);

  // Estado del modal de previsualización
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewTracks, setPreviewTracks] = useState<TrackItem[]>([]);

  useEffect(() => {
    if (sourceMode === 'top_period') {
      const count = Math.min(trackCount > 50 ? 15 : trackCount || 15, maxAvailable || 15);
      setTrackCount(count);
      setName(`Mis Top ${count} — ${TIME_RANGE_LABELS[timeRange]}`);
      setDescription(`Generada con VibeDeck según mi historial (${TIME_RANGE_LABELS[timeRange]}).`);
    } else {
      const count = Math.min(200, maxAvailable || 200);
      setTrackCount(count);
      setName(`Top ${count} Más Repetidas en mis Playlists`);
      setDescription(
        'Las canciones que más se repiten entre mis playlists de Spotify, generada con VibeDeck.'
      );
    }
    setCreatedResult(null);
    setFormError(null);
  }, [sourceMode, timeRange, maxAvailable]);

  const handleScanPlaylists = async () => {
    if (isScanningPlaylists) return;
    setFormError(null);
    setCreatedResult(null);
    setIsScanningPlaylists(true);
    setScanProgress('Leyendo tus playlists...');

    try {
      const result = await fetchTopRepeatedTracksAcrossPlaylists(undefined, (scanned, total) => {
        setScanProgress(`Analizando playlist ${scanned} de ${total}...`);
      });
      setRepeatedTracks(result.tracks);
      setScannedPlaylistsCount(result.scannedPlaylists);
      if (result.tracks.length === 0) {
        setFormError('No se encontraron canciones válidas en tus playlists.');
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'No se pudieron analizar tus playlists en este momento.'
      );
    } finally {
      setIsScanningPlaylists(false);
      setScanProgress(null);
    }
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
      setFormError(firstError ?? 'Revisá los datos del formulario.');
      return;
    }

    if (validation.data.trackCount > maxAvailable) {
      setFormError(`Solo hay ${maxAvailable} canciones disponibles en esta selección.`);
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
          ? { timeRange, sourceLabel: TIME_RANGE_LABELS[timeRange] }
          : { sourceLabel: `Top repetidas (${scannedPlaylistsCount} playlists analizadas)` }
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
        setFormError('No se pudo crear la playlist.');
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
            {scanProgress ?? 'Analizando tus playlists...'}
          </span>
        </div>
      )}

      <div className={styles.header}>
        <div>
          <span className={styles.badge}>Privada</span>
          <h2 id="playlist-creator-heading" className={styles.title}>
            Guardar como Playlist
          </h2>
        </div>

        {/* Selector de origen: Ranking del período vs Top 200 más repetidas en playlists */}
        <div className={styles.modeSwitch} role="group" aria-label="Origen de las canciones">
          <button
            type="button"
            className={`${styles.modeBtn} ${sourceMode === 'top_period' ? styles.modeBtnActive : ''}`}
            onClick={() => handleSelectMode('top_period')}
            disabled={isSubmitting || isScanningPlaylists}
          >
            Top del período ({TIME_RANGE_LABELS[timeRange]})
          </button>
          <button
            type="button"
            className={`${styles.modeBtn} ${
              sourceMode === 'repeated_playlists' ? styles.modeBtnActive : ''
            }`}
            onClick={() => handleSelectMode('repeated_playlists')}
            disabled={isSubmitting || isScanningPlaylists}
          >
            Top 200 más repetidas en mis playlists
          </button>
        </div>

        {sourceMode === 'top_period' ? (
          <p className={styles.subtitle}>
            Toma las primeras N canciones del ranking activo ({maxAvailable} disponibles). Vas a
            poder revisarlas en una vista previa antes de crear la playlist.
          </p>
        ) : (
          <div className={styles.scanRow}>
            <p className={styles.subtitle}>
              {isScanningPlaylists
                ? scanProgress ?? 'Analizando tus playlists...'
                : repeatedTracks !== null
                ? `Se analizaron ${scannedPlaylistsCount} playlists y se encontraron ${repeatedTracks.length} canciones únicas ordenadas por repetición.`
                : 'Analiza todas tus playlists para detectar las 200 canciones que más veces aparecen.'}
            </p>
            {!isScanningPlaylists && (
              <button
                type="button"
                className={styles.rescanBtn}
                onClick={handleScanPlaylists}
                disabled={isSubmitting}
              >
                {repeatedTracks === null ? 'Analizar mis playlists' : 'Volver a analizar'}
              </button>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleOpenPreview} className={styles.form} noValidate>
        <div className={styles.fieldRow}>
          <label className={styles.label} htmlFor="pl-name">
            Nombre de la playlist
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
          <div className={styles.fieldRow}>
            <label className={styles.label} htmlFor="pl-count">
              Cantidad de canciones (1 a {maxAvailable || (sourceMode === 'top_period' ? 50 : 200)})
            </label>
            <input
              id="pl-count"
              type="number"
              className={styles.input}
              min={1}
              max={maxAvailable || (sourceMode === 'top_period' ? 50 : 200)}
              value={trackCount}
              onChange={(e) => setTrackCount(Number(e.target.value))}
              disabled={isDisabled}
              required
            />
          </div>

          <div className={styles.fieldRow}>
            <label className={styles.label} htmlFor="pl-desc">
              Descripción (opcional)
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

        {formError && (
          <div role="alert" className={styles.errorBox}>
            {formError}
          </div>
        )}

        <button type="submit" className={styles.submitBtn} disabled={isDisabled}>
          {isSubmitting
            ? 'Creando playlist...'
            : 'Previsualizar canciones y crear playlist'}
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
            <span className={styles.resultTag}>Playlist privada creada</span>
            <h3 className={styles.resultName}>{createdResult.name}</h3>
            <p className={styles.resultMeta}>
              Origen:{' '}
              <strong>
                {createdResult.sourceLabel ??
                  (createdResult.timeRange ? TIME_RANGE_LABELS[createdResult.timeRange] : '')}
              </strong>{' '}
              · <strong>{createdResult.trackCount}</strong> canciones
            </p>
            <a
              href={createdResult.spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.openSpotifyLink}
            >
              Abrir en Spotify ↗
            </a>
          </div>
        </div>
      )}
    </section>
  );
};