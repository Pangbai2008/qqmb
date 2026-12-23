import { Prisma } from '@prisma/client';
import prisma from '../../lib/prisma';
import { AppError } from '../../utils/error';
import { assertOwnerOrAdmin } from '../../utils/permission';
import { MUSIC_FULL_INCLUDE } from '../../lib/prisma-selects';
import { CreateMusicInput, UpdateMusicInput } from './music.schema';

export async function listMusics(tagId?: string, userId?: string, q?: string) {
  const where: Record<string, unknown> = {};
  if (tagId) {
    where.tags = { some: { tagId } };
  }
  if (userId) {
    where.userId = userId;
  }
  const keyword = q?.trim();
  if (keyword) {
    where.OR = [
      { title: { contains: keyword, mode: 'insensitive' } },
      { artist: { contains: keyword, mode: 'insensitive' } },
      { tags: { some: { tag: { name: { contains: keyword, mode: 'insensitive' } } } } },
    ];
  }
  return prisma.music.findMany({
    where,
    include: MUSIC_FULL_INCLUDE,
    // 搜索或按标签筛选时，结果按喜欢数从高到低排序
    orderBy:
      keyword || tagId
        ? { likes: { _count: Prisma.SortOrder.desc } }
        : undefined,
  });
}

export async function getMusicById(id: string) {
  const music = await prisma.music.findUnique({
    where: { id },
    include: MUSIC_FULL_INCLUDE,
  });
  if (!music) throw new AppError('音乐不存在', 404);
  return music;
}

export async function createMusic(input: CreateMusicInput, userId: string) {
  const { tagIds, title, artist, url, cover } = input;

  const data: Prisma.MusicCreateInput = {
    title,
    artist,
    url: url || null,
    cover: cover || null,
    user: { connect: { id: userId } },
    tags: tagIds?.length
      ? { create: tagIds.map((tagId) => ({ tagId })) }
      : undefined,
  };

  return prisma.music.create({
    data,
    include: MUSIC_FULL_INCLUDE,
  });
}

export async function updateMusic(
  id: string,
  input: UpdateMusicInput,
  currentUserId: string,
  currentRole: 'USER' | 'ADMIN'
) {
  const music = await prisma.music.findUnique({ where: { id } });
  if (!music) throw new AppError('音乐不存在', 404);

  assertOwnerOrAdmin(currentUserId, music.userId, currentRole);

  const { tagIds, ...rest } = input;

  const data: Record<string, unknown> = {};
  if (rest.title !== undefined) data.title = rest.title;
  if (rest.artist !== undefined) data.artist = rest.artist;
  if (rest.url !== undefined) data.url = rest.url || null;
  if (rest.cover !== undefined) data.cover = rest.cover || null;

  const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    if (tagIds !== undefined) {
      await tx.musicTag.deleteMany({ where: { musicId: id } });
      if (tagIds.length > 0) {
        await tx.musicTag.createMany({
          data: tagIds.map((tagId) => ({ musicId: id, tagId })),
        });
      }
    }
    return tx.music.update({
      where: { id },
      data,
      include: MUSIC_FULL_INCLUDE,
    });
  });

  return updated;
}

export async function deleteMusic(
  id: string,
  currentUserId: string,
  currentRole: 'USER' | 'ADMIN'
) {
  const music = await prisma.music.findUnique({ where: { id } });
  if (!music) throw new AppError('音乐不存在', 404);

  assertOwnerOrAdmin(currentUserId, music.userId, currentRole);

  await prisma.music.delete({ where: { id } });
}

export async function deleteMusicsBatch(ids: string[]) {
  const result = await prisma.music.deleteMany({ where: { id: { in: ids } } });
  return result.count;
}
