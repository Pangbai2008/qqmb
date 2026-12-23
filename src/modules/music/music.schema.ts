import { z } from 'zod';
import { hasSensitiveWord } from '../../utils/sensitive-word';

const mediaUrlSchema = z.union([
  z.string().url(),
  z.string().regex(/^\/uploads\/.+/, '必须是有效的 URL 或上传文件相对路径'),
  z.literal(''),
]);

const musicTitleSchema = z
  .string()
  .min(1)
  .max(100)
  .refine((v) => !hasSensitiveWord(v), '标题包含敏感词');

const musicArtistSchema = z
  .string()
  .min(1)
  .max(100)
  .refine((v) => !hasSensitiveWord(v), '艺术家包含敏感词');

export const createMusicSchema = z.object({
  title: musicTitleSchema,
  artist: musicArtistSchema,
  url: mediaUrlSchema.optional(),
  cover: mediaUrlSchema.optional(),
  tagIds: z.array(z.string()).max(10).optional(),
});

export const updateMusicSchema = z.object({
  title: musicTitleSchema.optional(),
  artist: musicArtistSchema.optional(),
  url: mediaUrlSchema.optional(),
  cover: mediaUrlSchema.optional(),
  tagIds: z.array(z.string()).max(10).optional(),
});

export const listMusicQuerySchema = z.object({
  tagId: z.string().optional(),
  userId: z.string().optional(),
  q: z.string().optional(),
});

export const batchDeleteMusicSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(100),
});

export type CreateMusicInput = z.infer<typeof createMusicSchema>;
export type UpdateMusicInput = z.infer<typeof updateMusicSchema>;
