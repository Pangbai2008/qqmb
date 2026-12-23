import prisma from '../../lib/prisma';
import { AppError } from '../../utils/error';
import { MUSIC_UPLOADER_SELECT } from '../../lib/prisma-selects';
import { CreateCommentInput } from './comment.schema';

interface ReplyItem {
  id: string;
  content: string;
  userId: string;
  createdAt: Date;
  user: { id: string; username: string; avatar: string | null };
  likes: { userId: string }[];
  replyTarget: { username: string; userId: string } | null;
}

interface CommentListItem {
  id: string;
  content: string;
  userId: string;
  musicId: string;
  parentCommentId: string | null;
  createdAt: Date;
  user: { id: string; username: string; avatar: string | null };
  likes: { userId: string }[];
  replies: ReplyItem[];
  _count: { likes: number; replies: number };
}

export async function listComments(musicId: string): Promise<CommentListItem[]> {
  const music = await prisma.music.findUnique({ where: { id: musicId } });
  if (!music) throw new AppError('音乐不存在', 404);

  // 一级评论：parentCommentId 为 null
  const topComments = await prisma.comment.findMany({
    where: { musicId, parentCommentId: null },
    include: {
      user: { select: MUSIC_UPLOADER_SELECT },
      likes: { select: { userId: true } },
      _count: { select: { likes: true, replies: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  // 所有有父评论的回复（二级及以下），一次性扁平加载
  const allReplies = await prisma.comment.findMany({
    where: { musicId, parentCommentId: { not: null } },
    select: {
      id: true,
      content: true,
      userId: true,
      parentCommentId: true,
      createdAt: true,
      user: { select: MUSIC_UPLOADER_SELECT },
      likes: { select: { userId: true } },
    },
  });

  // 评论索引：用于向上追溯所属一级评论、以及查找被回复评论的作者
  const topById = new Map<string, (typeof topComments)[number]>();
  for (const top of topComments) topById.set(top.id, top);

  const replyById = new Map<string, (typeof allReplies)[number]>();
  for (const rep of allReplies) replyById.set(rep.id, rep);

  // 追溯某条回复所属的一级评论 id
  const findRootId = (parentCommentId: string | null): string | null => {
    let pid = parentCommentId;
    while (pid) {
      if (topById.has(pid)) return pid;
      const parent = replyById.get(pid);
      if (!parent) return null;
      pid = parent.parentCommentId;
    }
    return null;
  };

  // 被回复评论的作者（父评论为一级评论时取一级评论作者）
  const findParentAuthor = (
    parentCommentId: string | null,
  ): { username: string; userId: string } | null => {
    if (!parentCommentId) return null;
    const top = topById.get(parentCommentId);
    if (top) return { username: top.user.username, userId: top.userId };
    const parent = replyById.get(parentCommentId);
    if (!parent) return null;
    return { username: parent.user.username, userId: parent.userId };
  };

  // 扁平化：所有后代回复统一归到所属一级评论下，展示最多两级
  const flat = topComments.map((top) => {
    const replies: ReplyItem[] = allReplies
      .filter((rep) => findRootId(rep.parentCommentId) === top.id)
      .map((rep) => ({
        id: rep.id,
        content: rep.content,
        userId: rep.userId,
        createdAt: rep.createdAt,
        user: rep.user,
        likes: rep.likes,
        replyTarget: findParentAuthor(rep.parentCommentId),
      }))
      .sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );

    return {
      ...top,
      replies,
    } as unknown as CommentListItem;
  });

  // 按一级评论的喜欢数从高到低排序
  flat.sort((a, b) => b.likes.length - a.likes.length);

  return flat;
}

export async function createComment(input: CreateCommentInput, userId: string) {
  const { musicId, content, parentCommentId } = input;

  const music = await prisma.music.findUnique({ where: { id: musicId } });
  if (!music) throw new AppError('音乐不存在', 404);

  let receiverId: string | undefined;

  if (parentCommentId) {
    const parent = await prisma.comment.findUnique({ where: { id: parentCommentId } });
    if (!parent) throw new AppError('被回复的评论不存在', 404);
    if (parent.musicId !== musicId) {
      throw new AppError('回复的评论不属于该音乐', 400);
    }

    // 被回复评论的作者即为通知接收人（回复自己则不产生通知）
    if (parent.userId !== userId) {
      receiverId = parent.userId;
    }
  }

  const created = await prisma.comment.create({
    data: {
      content,
      userId,
      musicId,
      parentCommentId: parentCommentId ?? undefined,
    },
    include: {
      user: { select: MUSIC_UPLOADER_SELECT },
      likes: { select: { userId: true } },
      _count: { select: { likes: true, replies: true } },
    },
  });

  // 同一事务内为被回复人创建一条信息通知
  if (receiverId) {
    await prisma.message.create({
      data: { receiverId, commentId: created.id },
    });
  }

  return created;
}

export async function deleteComment(userId: string, commentId: string) {
  const comment = await prisma.comment.findUnique({ where: { id: commentId } });
  if (!comment) throw new AppError('评论不存在', 404);
  if (comment.userId !== userId) {
    throw new AppError('只能删除自己的评论', 403);
  }

  // Prisma onDelete: Cascade 会自动删除该评论的所有子回复
  await prisma.comment.delete({ where: { id: commentId } });
  return { deleted: true };
}

export async function toggleCommentLike(userId: string, commentId: string) {
  const comment = await prisma.comment.findUnique({ where: { id: commentId } });
  if (!comment) throw new AppError('评论不存在', 404);

  const existing = await prisma.commentLike.findUnique({
    where: {
      userId_commentId: { userId, commentId },
    },
  });

  if (existing) {
    await prisma.commentLike.delete({ where: { id: existing.id } });
    return { liked: false };
  }

  const created = await prisma.commentLike.create({ data: { userId, commentId } });

  // 点赞他人的评论时，给评论作者生成一条评论点赞通知
  if (comment.userId !== userId) {
    await prisma.message.create({
      data: { receiverId: comment.userId, commentLikeId: created.id },
    });
  }

  return { liked: true };
}
