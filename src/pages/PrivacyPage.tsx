import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import styles from './Pages.module.css';

export const PrivacyPage: React.FC = () => {
  const { isAuthenticated, unlink } = useAuth();

  return (
    <main className={styles.textPage}>
      <div className={styles.articleCard}>
        <Link to="/" className={styles.backLink}>
          ← Volver
        </Link>
        <h1 className={styles.sectionTitle}>Política de privacidad</h1>

        <h2>1. Qué información leemos de Spotify</h2>
        <p>
          Al iniciar sesión autorizás únicamente los permisos necesarios para el funcionamiento de
          la aplicación:
        </p>
        <ul>
          <li>
            <strong>Perfil básico (<code>user-read-private</code>):</strong> tu nombre visible e
            imagen de perfil para identificar tu sesión.
          </li>
          <li>
            <strong>Top canciones y artistas (<code>user-top-read</code>):</strong> tus listas de
            favoritos por período para mostrar el Top 5 y poblar el generador de playlists.
          </li>
          <li>
            <strong>Reproducciones recientes (<code>user-read-recently-played</code>):</strong> las
            últimas 50 canciones escuchadas, mostradas en tiempo real sin guardar historial.
          </li>
          <li>
            <strong>Playlists privadas (<code>playlist-modify-private</code>,{' '}
            <code>playlist-read-private</code>):</strong> leer tus playlists para detectar canciones
            repetidas, crear playlists privadas a pedido tuyo y verificar su creación ante
            eventuales cortes de red.
          </li>
        </ul>

        <h2>2. Dónde se almacenan tus datos</h2>
        <p>
          VibeDeck es una aplicación estática sin servidor propio ni base de datos. Tus tokens de
          acceso se guardan exclusivamente en el almacenamiento local (<code>localStorage</code>) de
          tu propio navegador, y los datos musicales consultados viven únicamente en la memoria RAM
          de la pestaña mientras la tenés abierta. No utilizamos herramientas de analítica ni
          registramos logs con tus datos.
        </p>

        <h2>3. Playlists generadas y desvinculación</h2>
        <p>
          Las playlists privadas que generes pertenecen a tu cuenta de Spotify y permanecen allí
          incluso si dejás de usar esta aplicación.
        </p>
        <p>
          Podés revocar el acceso en cualquier momento borrando los datos locales y quitando el
          permiso desde la página de aplicaciones conectadas de Spotify.
        </p>

        {isAuthenticated ? (
          <button type="button" onClick={unlink} className={styles.primaryBtn}>
            Borrar datos locales y desvincular en Spotify
          </button>
        ) : (
          <a
            href="https://www.spotify.com/account/apps/"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.primaryBtn}
          >
            Ir a aplicaciones conectadas en Spotify ↗
          </a>
        )}
      </div>
    </main>
  );
};
