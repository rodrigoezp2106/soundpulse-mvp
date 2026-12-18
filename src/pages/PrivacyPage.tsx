import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { localize, useLanguage } from '../shared/useLanguage';
import styles from './Pages.module.css';

export const PrivacyPage: React.FC = () => {
  const { isAuthenticated, unlink } = useAuth();
  const language = useLanguage();
  const text = (spanish: string, english: string) => localize(language, spanish, english);

  return (
    <main className={styles.textPage}>
      <div className={styles.articleCard}>
        <Link to="/" className={styles.backLink}>
          {text('← Volver', '← Back')}
        </Link>
        <h1 className={styles.sectionTitle}>{text('Política de privacidad', 'Privacy policy')}</h1>

        <h2>{text('1. Qué información leemos de Spotify', '1. Information we access from Spotify')}</h2>
        <p>
          {text('Al iniciar sesión autorizás únicamente los permisos necesarios para el funcionamiento de la aplicación:', 'When you sign in, you authorize only the permissions needed for the app to work:')}
        </p>
        <ul>
          <li>
            <strong>{text('Perfil básico', 'Basic profile')} (<code>user-read-private</code>):</strong> {text('tu nombre visible e imagen de perfil para identificar tu sesión.', 'your display name and profile picture to identify your session.')}
          </li>
          <li>
            <strong>{text('Top canciones y artistas', 'Top tracks and artists')} (<code>user-top-read</code>):</strong> {text('tus listas de favoritos por período para mostrar el Top 5 y poblar el generador de playlists.', 'your favorites for each period, used to show your Top 5 and populate the playlist creator.')}
          </li>
          <li>
            <strong>{text('Reproducciones recientes', 'Recently played')} (<code>user-read-recently-played</code>):</strong> {text('las últimas 50 canciones escuchadas, mostradas en tiempo real sin guardar historial.', 'your 50 most recent tracks, shown in real time without storing your listening history.')}
          </li>
          <li>
            <strong>{text('Playlists privadas', 'Private playlists')} (<code>playlist-modify-private</code>,{' '}
            <code>playlist-read-private</code>):</strong> {text('leer tus playlists para detectar canciones repetidas, crear playlists privadas a pedido tuyo y verificar su creación ante eventuales cortes de red.', 'read your playlists to find repeated tracks, create private playlists at your request, and verify creation if the network connection drops.')}
          </li>
        </ul>

        <h2>{text('2. Dónde se almacenan tus datos', '2. Where your data is stored')}</h2>
        <p>
          {text('VibeDeck es una aplicación estática sin servidor propio ni base de datos. Tus tokens de acceso se guardan exclusivamente en el almacenamiento local (', 'VibeDeck is a static application with no server or database. Your access tokens are stored only in your browser’s local storage (')}<code>localStorage</code>{text(') de tu propio navegador, y los datos musicales consultados viven únicamente en la memoria RAM de la pestaña mientras la tenés abierta. No utilizamos herramientas de analítica ni registramos logs con tus datos.', ') on your device. Music data stays in the tab’s memory while it is open. We do not use analytics tools or log your data.')}
        </p>

        <h2>{text('3. Playlists generadas y desvinculación', '3. Created playlists and disconnecting')}</h2>
        <p>
          {text('Las playlists privadas que generes pertenecen a tu cuenta de Spotify y permanecen allí incluso si dejás de usar esta aplicación.', 'The private playlists you create belong to your Spotify account and remain there even if you stop using this app.')}
        </p>
        <p>
          {text('Podés revocar el acceso en cualquier momento borrando los datos locales y quitando el permiso desde la página de aplicaciones conectadas de Spotify.', 'You can revoke access at any time by clearing local data and removing the permission from Spotify’s connected apps page.')}
        </p>

        {isAuthenticated ? (
          <button type="button" onClick={unlink} className={styles.primaryBtn}>
            {text('Borrar datos locales y desvincular en Spotify', 'Clear local data and disconnect from Spotify')}
          </button>
        ) : (
          <a
            href="https://www.spotify.com/account/apps/"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.primaryBtn}
          >
            {text('Ir a aplicaciones conectadas en Spotify ↗', 'Go to connected apps on Spotify ↗')}
          </a>
        )}
      </div>
    </main>
  );
};
