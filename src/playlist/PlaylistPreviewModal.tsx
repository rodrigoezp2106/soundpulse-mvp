import React, { useEffect, useState } from 'react';
import { TrackItem } from '../spotify/types';
import { CoverImage } from '../shared/CoverImage';
import { localize, useLanguage } from '../shared/useLanguage';
import styles from './PlaylistPreviewModal.module.css';

interface PlaylistPreviewModalProps {
  isOpen: boolean;
  playlistName: string;
  playlistDescription: string;
  initialTracks: TrackItem[];
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (selectedTracks: TrackItem[]) => void;
}

export const PlaylistPreviewModal: React.FC<PlaylistPreviewModalProps> = ({
  isOpen,
  playlistName,
  playlistDescription,
  initialTracks,
  isSubmitting,
  onClose,
  onConfirm,
}) => {
  const language = useLanguage();
  const text = (spanish: string, english: string) => localize(language, spanish, english);
  const [tracks, setTracks] = useState<TrackItem[]>(initialTracks);

  useEffect(() => {
    setTracks(initialTracks);
  }, [initialTracks, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleRemoveTrack = (uri: string) => {
    setTracks((prev) => prev.filter((t) => t.uri !== uri));
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <div>
            <span className={styles.tag}>{text('Vista previa antes de crear', 'Preview before creating')}</span>
            <h3 id="preview-modal-title" className={styles.modalTitle}>
              {playlistName}
            </h3>
            {playlistDescription && (
              <p className={styles.modalDesc}>{playlistDescription}</p>
            )}
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={text('Cerrar vista previa', 'Close preview')}
          >
            ✕
          </button>
        </div>

        <div className={styles.summaryBar}>
          <span>
            {text('Se agregarán', 'Adding')} <strong>{tracks.length}</strong>{' '}
            {tracks.length === 1 ? text('canción', 'track') : text('canciones', 'tracks')} {text('a tu nueva playlist privada.', 'to your new private playlist.')}
          </span>
          {tracks.length < initialTracks.length && (
            <button
              type="button"
              className={styles.restoreBtn}
              onClick={() => setTracks(initialTracks)}
              disabled={isSubmitting}
            >
              {text('Restaurar todas', 'Restore all')} ({initialTracks.length})
            </button>
          )}
        </div>

        {tracks.length === 0 ? (
          <div className={styles.emptyNotice}>{text('Quitaste todas las canciones de la lista. Restaurá al menos una para crear la playlist.', 'You removed every track. Restore at least one to create the playlist.')}</div>
        ) : (
          <ol className={styles.trackList}>
            {tracks.map((track, index) => (
              <li key={track.uri} className={styles.trackRow}>
                <span className={styles.pos}>{index + 1}</span>
                <CoverImage
                  src={track.albumImageUrl}
                  alt={text(`Portada de ${track.albumName}`, `Cover art for ${track.albumName}`)}
                  size={42}
                />
                <div className={styles.trackMeta}>
                  <a
                    href={track.spotifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.trackName}
                  >
                    {track.name}
                  </a>
                  <span className={styles.trackArtists}>
                    {track.artists.map((a) => a.name).join(', ')}
                  </span>
                </div>
                {track.playlistOccurrences !== undefined && (
                  <span className={styles.occurrenceBadge}>
                    {text('En', 'In')} {track.playlistOccurrences}{' '}
                    {track.playlistOccurrences === 1 ? 'playlist' : 'playlists'}
                  </span>
                )}
                <button
                  type="button"
                  className={styles.removeBtn}
                  onClick={() => handleRemoveTrack(track.uri)}
                  disabled={isSubmitting}
                  aria-label={text(`Quitar ${track.name}`, `Remove ${track.name}`)}
                  title={text('Quitar de esta playlist', 'Remove from this playlist')}
                >
                  {text('Quitar', 'Remove')}
                </button>
              </li>
            ))}
          </ol>
        )}

        <div className={styles.modalFooter}>
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={onClose}
            disabled={isSubmitting}
          >
            {text('Cancelar', 'Cancel')}
          </button>
          <button
            type="button"
            className={styles.confirmBtn}
            disabled={isSubmitting || tracks.length === 0}
            onClick={() => onConfirm(tracks)}
          >
            {isSubmitting
              ? text('Creando playlist...', 'Creating playlist...')
              : text(`Confirmar y crear (${tracks.length} canciones)`, `Confirm and create (${tracks.length} tracks)`)}
          </button>
        </div>
      </div>
    </div>
  );
};
