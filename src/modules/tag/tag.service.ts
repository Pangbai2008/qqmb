import prisma from '../../lib/prisma';
import { AppError } from '../../utils/error';
import { CreateTagInput, UpdateTagInput } from './tag.schema';

export async function listTags() {
  return prisma.tag.findMany({
    include: {
      musics: { select: { musicId: true } },
    },
  });
}

export async function getTagById(id: string) {
  const tag = await prisma.tag.findUnique({
    where: { id },
    include: {
      musics: {
        select: {
          musicId: true,
          music: {
            select: { id: true, title: true, artist: true, cover: true },
          },
        },
      },
    },
  });
  if (!tag) throw new AppError('标签不存在', 404);
  return tag;
}

export async function createTag(input: CreateTagInput) {
  const existing = await prisma.tag.findUnique({ where: { name: input.name } });
  if (existing) throw new AppError('标签已存在', 409);

  return prisma.tag.create({ data: { name: input.name } });
}

export async function updateTag(id: string, input: UpdateTagInput) {
  const tag = await prisma.tag.findUnique({ where: { id } });
  if (!tag) throw new AppError('标签不存在', 404);

  const existing = await prisma.tag.findFirst({
    where: { name: input.name, NOT: { id } },
  });
  if (existing) throw new AppError('标签已存在', 409);

  return prisma.tag.update({
    where: { id },
    data: { name: input.name },
  });
}

export async function deleteTag(id: string) {
  const tag = await prisma.tag.findUnique({ where: { id } });
  if (!tag) throw new AppError('标签不存在', 404);

  await prisma.tag.delete({ where: { id } });
}
