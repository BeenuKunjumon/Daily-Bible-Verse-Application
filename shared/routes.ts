import { z } from 'zod';
import { insertVerseSchema, verses, settings, insertSettingsSchema } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  verses: {
    list: {
      method: 'GET' as const,
      path: '/api/verses' as const,
      responses: {
        200: z.array(z.custom<typeof verses.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/verses' as const,
      input: insertVerseSchema,
      responses: {
        201: z.custom<typeof verses.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/verses/:id' as const,
      input: z.object({
        reference: z.string().min(1).optional(),
        text: z.string().min(1).optional(),
        usedAt: z.string().nullable().optional(),
      }),
      responses: {
        200: z.custom<typeof verses.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
        500: errorSchemas.internal,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/verses/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  settings: {
    get: {
      method: 'GET' as const,
      path: '/api/settings' as const,
      responses: {
        200: z.custom<typeof settings.$inferSelect>(),
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/settings' as const,
      input: insertSettingsSchema.partial(),
      responses: {
        200: z.custom<typeof settings.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  whatsapp: {
    status: {
      method: 'GET' as const,
      path: '/api/whatsapp/status' as const,
      responses: {
        200: z.object({
          status: z.enum(['disconnected', 'qr', 'connected']),
          qrCode: z.string().optional(),
        }),
      }
    },
    groups: {
      method: 'GET' as const,
      path: '/api/whatsapp/groups' as const,
      responses: {
        200: z.array(z.object({
          id: z.string(),
          name: z.string(),
        })),
        500: errorSchemas.internal,
      }
    }
  },
  send: {
    sendVerse: {
      method: 'POST' as const,
      path: '/api/send-verse' as const,
      input: z.object({
        groupId: z.string().min(1, "Group ID is required"),
        verses: z.array(z.object({
          id: z.number().optional(),
          text: z.string().min(1),
          reference: z.string().min(1),
          label: z.string().optional(),
        })).optional(),
      }),
      responses: {
        200: z.object({
          success: z.boolean(),
          message: z.string(),
          verseReferences: z.array(z.string()).optional(),
        }),
        400: errorSchemas.validation,
        500: errorSchemas.internal,
      }
    },
    preview: {
      method: 'POST' as const,
      path: '/api/verse-preview' as const,
      input: z.object({
        verses: z.array(z.object({
          id: z.number().optional(),
          text: z.string().min(1),
          reference: z.string().min(1),
          label: z.string().optional(),
        })).optional(),
      }).optional(),
      responses: {
        200: z.object({
          verses: z.array(z.object({
            id: z.number().optional(),
            text: z.string(),
            reference: z.string(),
            label: z.string().optional(),
          })),
          imageDataUrl: z.string(),
        }),
        400: z.object({ message: z.string() }),
        500: errorSchemas.internal,
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type VerseInput = z.infer<typeof api.verses.create.input>;
export type VerseResponse = z.infer<typeof api.verses.create.responses[201]>;
export type SettingsUpdateInput = z.infer<typeof api.settings.update.input>;
export type SettingsResponse = z.infer<typeof api.settings.get.responses[200]>;
