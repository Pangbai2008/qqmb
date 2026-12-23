import { z } from 'zod';
import { hasSensitiveWord } from '../../utils/sensitive-word';

export const updateUserSchema = z.object({
  username: z
    .string()
    .min(2)
    .max(20)
    .refine((v) => !hasSensitiveWord(v), '名称包含敏感词')
    .optional(),
  email: z.string().email().optional(),
  // 支持外链图片，也支持本地上传后返回的 /uploads/xxx 相对路径
  avatar: z
    .string()
    .refine((v) => v === '' || /^\/uploads\//.test(v) || /^https?:\/\//.test(v), '头像地址不合法')
    .optional(),
});

export const changeRoleSchema = z.object({
  role: z.enum(['USER', 'ADMIN']),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).max(50),
});

export const batchDeleteUserSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(100),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ChangeRoleInput = z.infer<typeof changeRoleSchema>;
