import prisma from '../../lib/prisma';
import { AppError } from '../../utils/error';
import {
  CreateReportInput,
  BanReportInput,
  MuteReportInput,
} from './report.schema';

export interface AdminReportItem {
  id: string;
  reporterId: string;
  reportedUserId: string | null;
  reportedCommentId: string | null;
  reasons: string[];
  detail: string;
  imageUrl: string | null;
  status: string;
  createdAt: Date;
  handledAt: Date | null;
  mutedDays: number | null;
  bannedFor: string | null;
  reporter: { id: string; username: string; avatar: string | null } | null;
  reportedUser: {
    id: string;
    username: string;
    avatar: string | null;
    isBanned: boolean;
    banUntil: Date | null;
    isMuted: boolean;
    muteUntil: Date | null;
  } | null;
  reportedComment: {
    id: string;
    content: string;
    createdAt: Date;
    user: { id: string; username: string; avatar: string | null };
    music: { id: string; title: string; cover: string | null };
  } | null;
}

const ADMIN_REPORT_INCLUDE = {
  reporter: { select: { id: true, username: true, avatar: true } },
  reportedUser: {
    select: {
      id: true,
      username: true,
      avatar: true,
      isBanned: true,
      banUntil: true,
      isMuted: true,
      muteUntil: true,
    },
  },
  reportedComment: {
    select: {
      id: true,
      content: true,
      createdAt: true,
      user: { select: { id: true, username: true, avatar: true } },
      music: { select: { id: true, title: true, cover: true } },
    },
  },
} as const;

export async function createReport(input: CreateReportInput, userId: string) {
  const { reportedUserId, reportedCommentId, reasons, detail, imageUrl } = input;

  // 校验被举报对象存在
  if (reportedUserId) {
    const reportedUser = await prisma.user.findUnique({ where: { id: reportedUserId } });
    if (!reportedUser) throw new AppError('被举报用户不存在', 404);
    if (reportedUser.id === userId) {
      throw new AppError('不能举报自己', 400);
    }
  }

  if (reportedCommentId) {
    const comment = await prisma.comment.findUnique({ where: { id: reportedCommentId } });
    if (!comment) throw new AppError('被举报的评论不存在', 404);
    if (comment.userId === userId) {
      throw new AppError('不能举报自己的评论', 400);
    }
  }

  return prisma.report.create({
    data: {
      reporterId: userId,
      reportedUserId: reportedUserId ?? undefined,
      reportedCommentId: reportedCommentId ?? undefined,
      reasons,
      detail,
      imageUrl: imageUrl ?? undefined,
    },
  });
}

export async function listMyReports(userId: string) {
  const reports = await prisma.report.findMany({
    where: { reporterId: userId },
    orderBy: { createdAt: 'desc' },
    include: {
      reportedUser: { select: { id: true, username: true } },
      reportedComment: {
        select: {
          id: true,
          content: true,
          user: { select: { id: true, username: true } },
          music: { select: { id: true, title: true } },
        },
      },
    },
  });

  return reports.map((report) => ({
    ...report,
    // 统一格式：被举报目标描述
    target: report.reportedUser
      ? `用户 ${report.reportedUser.username}`
      : report.reportedComment
        ? `评论「${report.reportedComment.content.slice(0, 20)}${report.reportedComment.content.length > 20 ? '...' : ''}」`
        : '未知目标',
  }));
}

// ===== 管理员：举报处理 =====

/** 管理员查看全部举报（可按状态筛选） */
export async function adminListReports(status?: 'pending' | 'completed') {
  const where: Record<string, unknown> = {};
  if (status) where.status = status;

  return prisma.report.findMany({
    where,
    include: ADMIN_REPORT_INCLUDE,
    orderBy: { createdAt: 'desc' },
  }) as unknown as Promise<AdminReportItem[]>;
}

/** 管理员查看未处理举报数量 */
export async function adminPendingCount() {
  return prisma.report.count({ where: { status: 'pending' } });
}

async function getReportOr404(id: string) {
  const report = await prisma.report.findUnique({ where: { id } });
  if (!report) throw new AppError('举报记录不存在', 404);
  return report;
}

async function buildTargetLabel(report: {
  reportedUserId: string | null;
  reportedCommentId: string | null;
}): Promise<string> {
  if (report.reportedCommentId) {
    const comment = await prisma.comment.findUnique({
      where: { id: report.reportedCommentId },
      include: { user: { select: { username: true } } },
    });
    if (comment) {
      const text = comment.content.slice(0, 20);
      return `用户 ${comment.user.username} 的评论「${text}${comment.content.length > 20 ? '...' : ''}」`;
    }
  }
  if (report.reportedUserId) {
    const user = await prisma.user.findUnique({
      where: { id: report.reportedUserId },
    });
    if (user) return `用户 ${user.username}`;
  }
  return '未知对象';
}

/**
 * 确认举报：标记为已完成 + 给举报人发送完成通知 + 删除被举报评论
 */
export async function adminConfirmReport(id: string) {
  const report = await getReportOr404(id);
  if (report.status === 'completed') {
    throw new AppError('该举报已完成处理', 400);
  }

  const targetLabel = await buildTargetLabel(report);

  await prisma.$transaction(async (tx) => {
    // 标记完成
    await tx.report.update({
      where: { id },
      data: { status: 'completed', handledAt: new Date() },
    });

    // 给举报人发送"举报已处理"通知
    await tx.message.create({
      data: {
        receiverId: report.reporterId,
        reportId: id,
        reportTarget: targetLabel,
      },
    });

    // 删除被举报的评论（级联删除其回复与点赞）
    if (report.reportedCommentId) {
      await tx.comment.delete({ where: { id: report.reportedCommentId } });
    }
  });

  return okResult('已确认处理该举报');
}

/**
 * 恢复举报：将已完成的举报重新置为待处理
 */
export async function adminRestoreReport(id: string) {
  const report = await getReportOr404(id);
  if (report.status !== 'completed') {
    throw new AppError('该举报尚未完成，无需恢复', 400);
  }

  await prisma.$transaction(async (tx) => {
    await tx.report.update({
      where: { id },
      data: { status: 'pending', handledAt: null },
    });
    // 删除"举报完成"通知
    await tx.message.deleteMany({ where: { reportId: id } });
  });

  return okResult('已恢复为待处理');
}

/** 禁言被举报用户（默认 7 天） */
export async function adminMuteUser(reportId: string, input: MuteReportInput) {
  const report = await getReportOr404(reportId);
  const reportedUserId = report.reportedUserId;
  if (!reportedUserId) {
    throw new AppError('该举报没有关联的被举报用户，无法禁言', 400);
  }

  const until = new Date(Date.now() + input.days * 24 * 60 * 60 * 1000);
  await prisma.user.update({
    where: { id: reportedUserId },
    data: { isMuted: true, muteUntil: until },
  });
  await prisma.report.update({
    where: { id: reportId },
    data: { mutedDays: input.days, bannedFor: `禁言${input.days}天` },
  });

  return okResult(`已禁言被举报用户 ${input.days} 天`);
}

/** 账号封禁被举报用户（可选时长，不传则永久封禁） */
export async function adminBanUser(reportId: string, input: BanReportInput) {
  const report = await getReportOr404(reportId);
  const reportedUserId = report.reportedUserId;
  if (!reportedUserId) {
    throw new AppError('该举报没有关联的被举报用户，无法封禁', 400);
  }

  const bannedFor = input.days ? `${input.days}天` : '永久';
  const data: Record<string, unknown> = { isBanned: true };
  if (input.days) {
    data.banUntil = new Date(Date.now() + input.days * 24 * 60 * 60 * 1000);
  }

  await prisma.user.update({
    where: { id: reportedUserId },
    data,
  });
  await prisma.report.update({
    where: { id: reportId },
    data: { bannedFor },
  });

  return okResult(`已封禁被举报用户（${bannedFor}）`);
}

/** 撤回举报：撤销已执行的处罚（禁言 / 封禁）并将举报标记为已撤回 */
export async function adminRevokeReport(id: string) {
  const report = await getReportOr404(id);
  if (report.status !== 'completed') {
    throw new AppError('仅已完成的举报支持撤回', 400);
  }
  const reportedUserId = report.reportedUserId;
  if (!reportedUserId) {
    throw new AppError('该举报没有关联的被举报用户，无需撤回', 400);
  }

  await prisma.$transaction(async (tx) => {
    // 撤销处罚
    const user = await tx.user.findUnique({ where: { id: reportedUserId } });
    if (user) {
      await tx.user.update({
        where: { id: reportedUserId },
        data: {
          isMuted: false,
          muteUntil: null,
          isBanned: false,
          banUntil: null,
        },
      });
    }
    // 标记为已撤回
    await tx.report.update({
      where: { id },
      data: { status: 'revoked', handledAt: null },
    });
  });

  return okResult('已撤回该举报，处罚已解除');
}

function okResult(message: string) {
  return { ok: true, message };
}
