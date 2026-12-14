import { z } from 'zod';

const envSchema = z.object({
  SPOTIFY_CLIENT_ID: z.string().min(1, 'SPOTIFY_CLIENT_ID es obligatorio'),
  REDIRECT_URI: z.string().url('REDIRECT_URI debe ser una URL válida'),
  ENABLE_TOP_ALBUMS: z
    .string()
    .optional()
    .default('true')
    .transform((val) => val.toLowerCase() !== 'false'),
});

const parsed = envSchema.safeParse({
  SPOTIFY_CLIENT_ID: import.meta.env.SPOTIFY_CLIENT_ID,
  REDIRECT_URI: import.meta.env.REDIRECT_URI,
  ENABLE_TOP_ALBUMS: import.meta.env.ENABLE_TOP_ALBUMS,
});

if (!parsed.success) {
  console.error('Error de configuración de entorno:', parsed.error.flatten().fieldErrors);
}

export const env = parsed.success
  ? parsed.data
  : {
      SPOTIFY_CLIENT_ID: import.meta.env.SPOTIFY_CLIENT_ID ?? '',
      REDIRECT_URI: import.meta.env.REDIRECT_URI ?? 'http://127.0.0.1:5173/callback',
      ENABLE_TOP_ALBUMS: true,
    };
