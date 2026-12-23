import { z } from 'zod';

export const toggleLikeSchema = z.object({
  musicId: z.string(),
});

export const listAllLikesQuerySchema = z.object({
  q: z.string().optional(),
});
