import { z } from 'zod';

export const REPORT_REASONS = [
  '色情低俗',
  '引战',
  '不友善言论',
  '传播他人隐私信息',
  '涉未成年人不良信息',
  '违规广告引流',
  '涉政敏感',
  '传播谣言',
  '涉嫌诈骗',
  '无关内容刷屏',
] as const;

export const reportReasonSchema = z.enum(REPORT_REASONS);

export const createReportSchema = z.object({
  reportedUserId: z.string().optional(),
  reportedCommentId: z.string().optional(),
  reasons: z.array(reportReasonSchema).min(1, '请选择举报原因').max(3, '最多选择3个原因'),
  detail: z.string().min(1, '请填写举报详情').max(200, '详情最多200字'),
  imageUrl: z.string().optional(),
}).refine(
  (data) => data.reportedUserId || data.reportedCommentId,
  { message: '缺少被举报对象', path: ['reportedUserId'] }
);

export type CreateReportInput = z.infer<typeof createReportSchema>;

// ===== 管理员举报处理 =====

// 禁言：默认 7 天
export const muteReportSchema = z.object({
  days: z.coerce.number().int().min(1).max(365).optional().default(7),
});
export type MuteReportInput = z.infer<typeof muteReportSchema>;

// 账号封禁：可选时间
export const banReportSchema = z.object({
  // 封禁时长（天），为空则永久封禁
  days: z.coerce.number().int().min(1).max(36500).optional(),
});
export type BanReportInput = z.infer<typeof banReportSchema>;

// 列表查询（可按状态筛选）
export const listReportsQuerySchema = z.object({
  status: z.enum(['pending', 'completed']).optional(),
});
