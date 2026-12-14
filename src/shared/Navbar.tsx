import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import styles from './Navbar.module.css';

const THEME_STORAGE_KEY = 'vd_theme';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout, unlink } = useAuth();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brandGroup}>
          <Link to="/" className={styles.brand}>
            VibeDeck
          </Link>
          <Link to="/privacy" className={styles.navLink}>
            Privacidad
          </Link>
        </div>

        <div className={styles.userActions}>
          <button
            type="button"
            onClick={toggleTheme}
            className={styles.secondaryBtn}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {theme === 'dark' ? '☀️ Modo claro' : '🌙 Modo oscuro'}
          </button>

          {isAuthenticated && user && (
            <>
              <a
                href={user.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.userBadge}
              >
                {user.imageUrl && (
                  <img
                    src={user.imageUrl}
                    alt={user.displayName}
                    width={28}
                    height={28}
                    className={styles.avatar}
                  />
                )}
                <span>{user.displayName}</span>
              </a>

              <button type="button" onClick={logout} className={styles.secondaryBtn}>
                Cerrar sesión
              </button>
              <button type="button" onClick={unlink} className={styles.dangerBtn}>
                Desvincular
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
