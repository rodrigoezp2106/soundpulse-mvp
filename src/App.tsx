import React from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { Navbar } from './shared/Navbar';
import { DashboardPage } from './stats/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { CallbackPage } from './pages/CallbackPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { localize, useLanguage } from './shared/useLanguage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

const HomeRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Cargando sesión...
      </div>
    );
  }
  return isAuthenticated ? <DashboardPage /> : <LandingPage />;
};

export const App: React.FC = () => {
  const language = useLanguage();
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Navbar />
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/callback" element={<CallbackPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <footer style={{ padding: '2rem 1.25rem', textAlign: 'center' }}>
            <Link to="/privacy" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
              {localize(language, 'Política de privacidad', 'Privacy policy')}
            </Link>
          </footer>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};
