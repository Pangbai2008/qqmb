import { Request, Response } from 'express';
import { catchAsync } from '../../utils/error';
import { ok, created } from '../../utils/response';
import { createMusicSchema, listMusicQuerySchema, updateMusicSchema, batchDeleteMusicSchema } from './music.schema';
import * as musicService from './music.service';

export const listMusics = catchAsync(async (req: Request, res: Response) => {
  const { tagId, userId, q } = listMusicQuerySchema.parse(req.query);
  const musics = await musicService.listMusics(tagId, userId, q);
  ok(res, musics);
});

export const listMyMusics = catchAsync(async (req: Request, res: Response) => {
  const { q } = listMusicQuerySchema.parse(req.query);
  const musics = await musicService.listMusics(undefined, req.user!.id, q);
  ok(res, musics);
});

export const getMusic = catchAsync(async (req: Request, res: Response) => {
  const music = await musicService.getMusicById(req.params.id);
  ok(res, music);
});

export const createMusic = catchAsync(async (req: Request, res: Response) => {
  const input = createMusicSchema.parse(req.body);
  const music = await musicService.createMusic(input, req.user!.id);
  created(res, music, '创建成功');
});

export const updateMusic = catchAsync(async (req: Request, res: Response) => {
  const input = updateMusicSchema.parse(req.body);
  const music = await musicService.updateMusic(
    req.params.id,
    input,
    req.user!.id,
    req.user!.role
  );
  ok(res, music, '更新成功');
});

export const deleteMusic = catchAsync(async (req: Request, res: Response) => {
  await musicService.deleteMusic(req.params.id, req.user!.id, req.user!.role);
  ok(res, undefined, '删除成功');
});

export const deleteMusicsBatch = catchAsync(async (req: Request, res: Response) => {
  const input = batchDeleteMusicSchema.parse(req.body);
  const count = await musicService.deleteMusicsBatch(input.ids);
  ok(res, { count }, `已删除 ${count} 首音乐`);
});
