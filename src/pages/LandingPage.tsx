import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { SpotifyAttribution } from '../shared/SpotifyAttribution';
import { useLanguage } from '../shared/useLanguage';
import styles from './Pages.module.css';

export const LandingPage: React.FC = () => {
  const { login } = useAuth();
  const language = useLanguage();

  const isEnglish = language === 'en';

  return (
    <main className={styles.centeredPage}>
      <div className={styles.heroCard}>
        <span className={styles.pill}>{isEnglish ? 'Personal Edition · Direct PKCE' : 'Edición Personal · PKCE Directo'}</span>
        <h1 className={styles.heroTitle}>{isEnglish ? 'Your music rankings and private playlists in seconds' : 'Tus rankings musicales y playlists privadas en segundos'}</h1>
        <p className={styles.heroText}>
          {isEnglish
            ? 'VibeDeck reads your songs, artists and recent plays directly in your browser, without intermediary servers or external storage of your data.'
            : 'VibeDeck consulta tus canciones, artistas y reproducciones recientes directamente desde tu navegador, sin servidores intermedios ni almacenamiento externo de tus datos.'}
        </p>

        <div className={styles.heroActions}>
          <button type="button" onClick={login} className={styles.primaryBtn}>
            {isEnglish ? 'Connect with Spotify' : 'Conectar con Spotify'}
          </button>
          <Link to="/privacy" className={styles.textLink}>
            {isEnglish ? 'Read privacy policy' : 'Leer política de privacidad'}
          </Link>
        </div>

        <div className={styles.attributionFooter}>
          <SpotifyAttribution contextText="Integración oficial con" contextTextEn="Official integration with" />
        </div>
      </div>
    </main>
  );
};
