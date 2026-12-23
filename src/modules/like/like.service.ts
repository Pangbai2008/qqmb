import { Prisma } from '@prisma/client';
import prisma from '../../lib/prisma';
import { AppError } from '../../utils/error';
import {
  MUSIC_FULL_INCLUDE,
  USER_PUBLIC_SELECT,
} from '../../lib/prisma-selects';

export async function listMyLikes(userId: string) {
  return prisma.like.findMany({
    where: { userId },
    include: { music: { include: MUSIC_FULL_INCLUDE } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listAllLikes(q?: string) {
  const keyword = q?.trim();

  const where: Prisma.LikeWhereInput = {};
  if (keyword) {
    where.OR = [
      { music: { title: { contains: keyword, mode: 'insensitive' } } },
      { music: { artist: { contains: keyword, mode: 'insensitive' } } },
      { user: { username: { contains: keyword, mode: 'insensitive' } } },
    ];
  }

  return prisma.like.findMany({
    where,
    include: {
      user: { select: USER_PUBLIC_SELECT },
      music: { include: MUSIC_FULL_INCLUDE },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function toggleLike(userId: string, musicId: string) {
  const music = await prisma.music.findUnique({ where: { id: musicId } });
  if (!music) throw new AppError('音乐不存在', 404);

  const existing = await prisma.like.findUnique({
    where: { userId_musicId: { userId, musicId } },
  });

  if (existing) {
    await prisma.like.delete({ where: { id: existing.id } });
    return { liked: false };
  }

  const created = await prisma.like.create({ data: { userId, musicId } });

  // 若点赞的不是自己的音乐，则给音乐作者生成一条点赞通知
  if (music.userId !== userId) {
    await prisma.message.create({
      data: { receiverId: music.userId, likeId: created.id },
    });
  }

  return { liked: true };
}

export async function isLiked(userId: string, musicId: string) {
  const like = await prisma.like.findUnique({
    where: { userId_musicId: { userId, musicId } },
  });
  return { liked: !!like };
}
