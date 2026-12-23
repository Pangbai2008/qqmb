import prisma from '../../lib/prisma';
import { AppError } from '../../utils/error';

export interface MessageActor {
  id: string;
  username: string;
  avatar: string | null;
}

export type MessageType = 'reply' | 'comment-like' | 'music-like' | 'report-handled';

export interface MessageListResult {
  type: MessageType;
  id: string;
  readAt: Date | null;
  createdAt: Date;
  actor: MessageActor;
  content: string;
  musicId?: string;
  musicTitle?: string;
  musicCover?: string | null;
  targetCommentId?: string;
  // 举报处理通知专用
  reportTarget?: string;
}

type CommentInclude = {
  id: string;
  content: string;
  musicId: string;
  user: MessageActor;
  music: { id: string; title: string };
};

type LikeInclude = {
  user: MessageActor;
  music: { id: string; title: string; cover: string | null };
};

type CommentLikeInclude = {
  comment: CommentInclude;
};

type ReportInclude = {
  id: string;
  status: string;
  reportedUser: { username: string } | null;
  reportedComment: { content: string } | null;
};

type RawMessage = {
  id: string;
  readAt: Date | null;
  createdAt: Date;
  comment: CommentInclude | null;
  like: LikeInclude | null;
  commentLike: CommentLikeInclude | null;
  report: ReportInclude | null;
  reportTarget: string | null;
};

const COMMENT_SELECT = {
  id: true,
  content: true,
  musicId: true,
  user: { select: { id: true, username: true, avatar: true } },
  music: { select: { id: true, title: true } },
} as const;

export async function listMessages(
  userId: string,
  limit = 50
): Promise<MessageListResult[]> {
  const items = (await prisma.message.findMany({
    where: { receiverId: userId },
    include: {
      // 回复通知
      comment: { select: COMMENT_SELECT },
      // 音乐点赞通知
      like: {
        select: {
          user: { select: { id: true, username: true, avatar: true } },
          music: { select: { id: true, title: true, cover: true } },
        },
      },
      // 评论点赞通知
      commentLike: {
        select: {
          comment: {
            select: {
              ...COMMENT_SELECT,
              music: { select: { id: true, title: true, cover: true } },
            },
          },
        },
      },
      // 举报处理完成通知
      report: {
        select: {
          id: true,
          status: true,
          reportedUser: { select: { username: true } },
          reportedComment: { select: { content: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })) as unknown as RawMessage[];

  const result: MessageListResult[] = [];

  for (const m of items) {
    if (m.comment) {
      result.push({
        type: 'reply',
        id: m.id,
        readAt: m.readAt,
        createdAt: m.createdAt,
        actor: m.comment.user,
        content: m.comment.content,
        musicId: m.comment.musicId,
        musicTitle: m.comment.music.title,
        targetCommentId: m.comment.id,
      });
    } else if (m.like) {
      result.push({
        type: 'music-like',
        id: m.id,
        readAt: m.readAt,
        createdAt: m.createdAt,
        actor: m.like.user,
        content: '',
        musicId: m.like.music.id,
        musicTitle: m.like.music.title,
        musicCover: m.like.music.cover,
      });
    } else if (m.commentLike) {
      const c = m.commentLike.comment;
      result.push({
        type: 'comment-like',
        id: m.id,
        readAt: m.readAt,
        createdAt: m.createdAt,
        actor: c.user,
        content: c.content,
        musicId: c.musicId,
        musicTitle: c.music.title,
        musicCover: (c.music as { cover?: string | null }).cover ?? null,
        targetCommentId: c.id,
      });
    } else if (m.report) {
      // 系统通知：举报处理结果，actor 标记为"系统"
      result.push({
        type: 'report-handled',
        id: m.id,
        readAt: m.readAt,
        createdAt: m.createdAt,
        actor: { id: 'system', username: '系统', avatar: null },
        content: m.reportTarget ?? '您的举报已处理',
        reportTarget: m.reportTarget ?? undefined,
      });
    }
  }

  return result;
}

export async function countUnread(userId: string) {
  return prisma.message.count({ where: { receiverId: userId, readAt: null } });
}

export async function markRead(userId: string, messageId: string) {
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message) throw new AppError('信息不存在', 404);
  if (message.receiverId !== userId) throw new AppError('无权操作该信息', 403);
  if (message.readAt) return { read: true };

  await prisma.message.update({ where: { id: messageId }, data: { readAt: new Date() } });
  return { read: true };
}

export async function markAllRead(userId: string) {
  const result = await prisma.message.updateMany({
    where: { receiverId: userId, readAt: null },
    data: { readAt: new Date() },
  });
  return { updated: result.count };
}

// 清除已读：删除当前用户所有已读信息
export async function clearRead(userId: string) {
  const result = await prisma.message.deleteMany({
    where: { receiverId: userId, readAt: { not: null } },
  });
  return { deleted: result.count };
}

export async function deleteMessage(userId: string, messageId: string) {
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message) throw new AppError('信息不存在', 404);
  if (message.receiverId !== userId) throw new AppError('无权操作该信息', 403);

  await prisma.message.delete({ where: { id: messageId } });
  return { deleted: true };
}
