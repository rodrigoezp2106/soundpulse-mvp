import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { localize } from './useLanguage';
import styles from './Navbar.module.css';

const THEME_STORAGE_KEY = 'vd_theme';
const LANGUAGE_STORAGE_KEY = 'vd_language';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout, unlink } = useAuth();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  });
  const [language, setLanguage] = useState<'es' | 'en'>(() => {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY) === 'en' ? 'en' : 'es';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    window.dispatchEvent(new CustomEvent('vibedeck-language-change', { detail: language }));
  }, [language]);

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
        </div>

        <div className={styles.userActions}>
          <button
            type="button"
            onClick={toggleTheme}
            className={styles.secondaryBtn}
            aria-label={theme === 'dark' ? localize(language, 'Cambiar a modo claro', 'Switch to light mode') : localize(language, 'Cambiar a modo oscuro', 'Switch to dark mode')}
          >
            {theme === 'dark' ? localize(language, '☀️ Modo claro', '☀️ Light mode') : localize(language, '🌙 Modo oscuro', '🌙 Dark mode')}
          </button>
          <button
            type="button"
            onClick={() => setLanguage((prev) => (prev === 'es' ? 'en' : 'es'))}
            className={styles.secondaryBtn}
            aria-label={language === 'es' ? 'Cambiar a inglés' : 'Switch to Spanish'}
          >
            {language === 'es' ? 'EN' : 'ES'}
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
                {localize(language, 'Cerrar sesión', 'Log out')}
              </button>
              <button type="button" onClick={unlink} className={styles.dangerBtn}>
                {localize(language, 'Desvincular', 'Disconnect')}
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
