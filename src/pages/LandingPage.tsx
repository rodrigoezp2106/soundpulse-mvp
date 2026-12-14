import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { SpotifyAttribution } from '../shared/SpotifyAttribution';
import styles from './Pages.module.css';

export const LandingPage: React.FC = () => {
  const { login } = useAuth();

  return (
    <main className={styles.centeredPage}>
      <div className={styles.heroCard}>
        <span className={styles.pill}>Edición Personal · PKCE Directo</span>
        <h1 className={styles.heroTitle}>Tus rankings musicales y playlists privadas en segundos</h1>
        <p className={styles.heroText}>
          VibeDeck consulta tus canciones, artistas y reproducciones recientes directamente desde tu
          navegador, sin servidores intermedios ni almacenamiento externo de tus datos.
        </p>

        <div className={styles.heroActions}>
          <button type="button" onClick={login} className={styles.primaryBtn}>
            Conectar con Spotify
          </button>
          <Link to="/privacy" className={styles.textLink}>
            Leer política de privacidad
          </Link>
        </div>

        <div className={styles.attributionFooter}>
          <SpotifyAttribution contextText="Integración oficial con" />
        </div>
      </div>
    </main>
  );
};
