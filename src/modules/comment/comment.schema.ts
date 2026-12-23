import { z } from 'zod';
import { maskSensitiveWord } from '../../utils/sensitive-word';

export const createCommentSchema = z.object({
  musicId: z.string(),
  content: z
    .string()
    .min(1)
    .max(500)
    .transform((v) => maskSensitiveWord(v)),
  parentCommentId: z.string().optional(),
});

export const listCommentQuerySchema = z.object({
  musicId: z.string(),
});

export const toggleCommentLikeSchema = z.object({
  commentId: z.string(),
});

export const deleteCommentSchema = z.object({
  commentId: z.string(),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
