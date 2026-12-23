import { z } from 'zod';

export const listMessageQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(100).optional(),
});

export const messageActionSchema = z.object({
  messageId: z.string(),
});
