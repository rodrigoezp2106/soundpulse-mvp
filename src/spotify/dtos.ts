import { z } from 'zod';

export const spotifyImageSchema = z.object({
  url: z.string(),
  height: z.number().nullable().optional(),
  width: z.number().nullable().optional(),
});

export const spotifyExternalUrlsSchema = z.object({
  spotify: z.string().optional(),
});

export const spotifyUserDtoSchema = z.object({
  id: z.string(),
  display_name: z.string().nullable().optional(),
  images: z.array(spotifyImageSchema).optional().default([]),
  external_urls: spotifyExternalUrlsSchema.optional(),
});

export const spotifySimplifiedArtistDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  uri: z.string().optional(),
  external_urls: spotifyExternalUrlsSchema.optional(),
});

export const spotifyFullArtistDtoSchema = spotifySimplifiedArtistDtoSchema.extend({
  images: z.array(spotifyImageSchema).optional().default([]),
  genres: z.array(z.string()).optional().default([]),
});

export const spotifyAlbumDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  images: z.array(spotifyImageSchema).optional().default([]),
  artists: z.array(spotifySimplifiedArtistDtoSchema).optional().default([]),
  external_urls: spotifyExternalUrlsSchema.optional(),
  release_date: z.string().optional(),
});

export const spotifyTrackDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  uri: z.string(),
  duration_ms: z.number(),
  artists: z.array(spotifySimplifiedArtistDtoSchema),
  album: spotifyAlbumDtoSchema,
  external_urls: spotifyExternalUrlsSchema.optional(),
});

export const searchTracksResponseSchema = z.object({
  tracks: z.object({
    items: z.array(spotifyTrackDtoSchema),
    total: z.number(),
    next: z.string().nullable().optional(),
  }),
});

export const topTracksResponseSchema = z.object({
  items: z.array(spotifyTrackDtoSchema),
  total: z.number().optional(),
});

export const topArtistsResponseSchema = z.object({
  items: z.array(spotifyFullArtistDtoSchema),
  total: z.number().optional(),
});

export const recentlyPlayedItemSchema = z.object({
  track: spotifyTrackDtoSchema,
  played_at: z.string(),
});

export const recentlyPlayedResponseSchema = z.object({
  items: z.array(recentlyPlayedItemSchema),
});

export const playlistSummaryDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  images: z.array(spotifyImageSchema).nullable().optional().default([]),
  external_urls: spotifyExternalUrlsSchema.optional(),
  tracks: z
    .object({
      total: z.number(),
    })
    .optional(),
});

export const userPlaylistsResponseSchema = z.object({
  items: z.array(playlistSummaryDtoSchema),
  next: z.string().nullable().optional(),
});

export const playlistItemsResponseSchema = z.object({
  items: z.array(
    z.object({
      track: z
        .object({
          uri: z.string(),
        })
        .nullable(),
    })
  ),
  next: z.string().nullable().optional(),
});

// DTO completo de ítems de playlist para analizar canciones repetidas entre playlists
export const playlistDetailedTrackDtoSchema = z.object({
  id: z.string().nullable().optional(),
  name: z.string(),
  uri: z.string(),
  type: z.string().optional(),
  is_local: z.boolean().optional(),
  artists: z
    .array(
      z.object({
        id: z.string().nullable().optional(),
        name: z.string(),
        external_urls: spotifyExternalUrlsSchema.optional(),
      })
    )
    .optional()
    .default([]),
  album: z
    .object({
      id: z.string().nullable().optional(),
      name: z.string(),
      images: z.array(spotifyImageSchema).optional().default([]),
    })
    .optional(),
  external_urls: spotifyExternalUrlsSchema.optional(),
});

export const playlistDetailedItemsResponseSchema = z.object({
  items: z.array(
    z.object({
      track: playlistDetailedTrackDtoSchema.nullable().optional(),
      item: playlistDetailedTrackDtoSchema.nullable().optional(),
    })
  ),
  next: z.string().nullable().optional(),
});
