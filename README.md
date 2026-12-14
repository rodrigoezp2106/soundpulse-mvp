# VibeDeck — Top Tracks y Playlists (MVP)

Aplicación web SPA estática construida en **React + TypeScript + Vite** que interactúa directamente con la Web API de Spotify mediante **Authorization Code con PKCE**, sin backend ni base de datos propia.

## 1. Configuración en Spotify Developer Dashboard

1. Ingresá a [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) con tu cuenta **Spotify Premium**.
2. Creá una nueva App (nombre sugerido: `VibeDeck` — evitar prefijos como `Spot` o términos como `Wrapped`).
3. En **Settings -> Basic Information**:
   - Copiá el **Client ID**.
   - Agregá en **Redirect URIs**:
     - Desarrollo: `http://127.0.0.1:5173/callback` *(Importante: usar `127.0.0.1`, Spotify rechaza `localhost` en HTTP).*
     - Producción: `https://tu-dominio.pages.dev/callback` (o el dominio HTTPS de Azure Static Web Apps).
   - Marcá **Web API** en *APIs used*.
4. En **User Management**:
   - El tier **Personal** habilita al dueño (Premium) + hasta **5 usuarios** agregados manualmente por nombre y email de su cuenta Spotify.

## 2. Variables de entorno

Copiá `.env.example` a `.env`:

```bash
cp .env.example .env
```

Variables:
- `VITE_SPOTIFY_CLIENT_ID`: Client ID de tu app en Spotify.
- `VITE_REDIRECT_URI`: Debe coincidir exactamente con la Redirect URI configurada en el Dashboard (`http://127.0.0.1:5173/callback` en local).
- `VITE_ENABLE_TOP_ALBUMS`: `"true"` o `"false"`. Permite desactivar instantáneamente el cálculo local de Top 5 Álbumes.

## 3. Funcionalidades principales

- **Rankings por período:** `Últimas 4 semanas`, `Últimos 6 meses` y `Ultimo año`.
- **Top 100 más repetidas en tus playlists:** Escanea tus playlists de Spotify, detecta las 100 canciones que más veces se repiten entre ellas y permite generar una playlist privada.
- **Modal de previsualización previa:** Antes de crear cualquier playlist privada (tanto desde tu Top por período como desde el Top 100 de playlists repetidas), abre un modal con el listado completo de canciones a incluir para revisarlas o quitar alguna antes de confirmar.
- **Tema Dual:** Modo claro editorial por defecto y selector de Modo Oscuro con paleta `#121212` / `#1DB954`.

## 4. Ejecución y Tests

```bash
npm install
npm run dev          # Levanta en http://127.0.0.1:5173
npm test             # Tests unitarios y de integración (Vitest)
npm run test:e2e     # Tests End-to-End (Playwright)
npm run build        # Build de producción en /dist
```
