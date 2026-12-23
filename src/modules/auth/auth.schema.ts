import { z } from 'zod';
import { hasSensitiveWord } from '../../utils/sensitive-word';

export const registerSchema = z.object({
  username: z
    .string()
    .min(2)
    .max(20)
    .refine((v) => !hasSensitiveWord(v), '用户名包含敏感词'),
  email: z.string().email(),
  password: z.string().min(6).max(50),
});

export const loginSchema = z.object({
  identifier: z
    .string()
    .min(1)
    .refine((v) => !hasSensitiveWord(v), '账号包含敏感词'),
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
