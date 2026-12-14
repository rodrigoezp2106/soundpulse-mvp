import { z } from 'zod';

const envSchema = z.object({
  VITE_SPOTIFY_CLIENT_ID: z.string().min(1, 'VITE_SPOTIFY_CLIENT_ID es obligatorio'),
  VITE_REDIRECT_URI: z.string().url('VITE_REDIRECT_URI debe ser una URL válida'),
  VITE_ENABLE_TOP_ALBUMS: z
    .string()
    .optional()
    .default('true')
    .transform((val) => val.toLowerCase() !== 'false'),
});

const parsed = envSchema.safeParse({
  VITE_SPOTIFY_CLIENT_ID: import.meta.env.VITE_SPOTIFY_CLIENT_ID,
  VITE_REDIRECT_URI: import.meta.env.VITE_REDIRECT_URI,
  VITE_ENABLE_TOP_ALBUMS: import.meta.env.VITE_ENABLE_TOP_ALBUMS,
});

if (!parsed.success) {
  console.error('Error de configuración de entorno:', parsed.error.flatten().fieldErrors);
}

export const env = parsed.success
  ? parsed.data
  : {
      VITE_SPOTIFY_CLIENT_ID: import.meta.env.VITE_SPOTIFY_CLIENT_ID ?? '',
      VITE_REDIRECT_URI: import.meta.env.VITE_REDIRECT_URI ?? 'http://127.0.0.1:5173/callback',
      VITE_ENABLE_TOP_ALBUMS: true,
    };
