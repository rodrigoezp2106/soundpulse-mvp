import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthError, handleCallback } from '../auth/authService';
import styles from './Pages.module.css';

export const CallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    (async () => {
      try {
        await handleCallback(searchParams);
        window.history.replaceState({}, document.title, '/callback');
        await refreshProfile();
        navigate('/', { replace: true });
      } catch (err) {
        if (err instanceof AuthError) {
          setErrorMessage(err.message);
        } else if (err instanceof Error) {
          setErrorMessage(err.message);
        } else {
          setErrorMessage('Ocurrió un error al completar el inicio de sesión.');
        }
      }
    })();
  }, [searchParams, navigate, refreshProfile]);

  if (errorMessage) {
    return (
      <main className={styles.centeredPage}>
        <div className={styles.heroCard} role="alert">
          <h1 className={styles.sectionTitle}>No se completó el acceso</h1>
          <p className={styles.heroText}>{errorMessage}</p>
          <Link to="/" className={styles.primaryBtn}>
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.centeredPage}>
      <div className={styles.heroCard}>
        <p className={styles.heroText}>Validando sesión con Spotify...</p>
      </div>
    </main>
  );
};
