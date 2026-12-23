import prisma from '../../lib/prisma';
import { AppError } from '../../utils/error';
import { USER_PUBLIC_SELECT } from '../../lib/prisma-selects';

/**
 * 关注 / 取消关注（切换）
 */
export async function toggleFollow(currentUserId: string, targetUserId: string) {
  if (currentUserId === targetUserId) {
    throw new AppError('不能关注自己', 400);
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) throw new AppError('用户不存在', 404);

  const existing = await prisma.follow.findUnique({
    where: {
      followerId_followingId: {
        followerId: currentUserId,
        followingId: targetUserId,
      },
    },
  });

  if (existing) {
    await prisma.follow.delete({ where: { id: existing.id } });
    return { following: false };
  }

  await prisma.follow.create({
    data: { followerId: currentUserId, followingId: targetUserId },
  });
  return { following: true };
}

/**
 * 我的粉丝列表
 */
export async function listFollowers(userId: string) {
  return prisma.follow.findMany({
    where: { followingId: userId },
    include: { follower: { select: USER_PUBLIC_SELECT } },
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * 我关注的人列表
 */
export async function listFollowing(userId: string) {
  return prisma.follow.findMany({
    where: { followerId: userId },
    include: { following: { select: USER_PUBLIC_SELECT } },
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * 是否已关注某用户
 */
export async function isFollowing(currentUserId: string, targetUserId: string) {
  const follow = await prisma.follow.findUnique({
    where: {
      followerId_followingId: {
        followerId: currentUserId,
        followingId: targetUserId,
      },
    },
  });
  return { following: !!follow };
}
