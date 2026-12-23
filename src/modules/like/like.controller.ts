import { Request, Response } from 'express';
import { catchAsync } from '../../utils/error';
import { ok } from '../../utils/response';
import { listAllLikesQuerySchema, toggleLikeSchema } from './like.schema';
import * as likeService from './like.service';

export const listMyLikes = catchAsync(async (req: Request, res: Response) => {
  const likes = await likeService.listMyLikes(req.user!.id);
  ok(res, likes);
});

export const listAllLikes = catchAsync(async (req: Request, res: Response) => {
  const { q } = listAllLikesQuerySchema.parse(req.query);
  const likes = await likeService.listAllLikes(q);
  ok(res, likes);
});

export const toggleLike = catchAsync(async (req: Request, res: Response) => {
  const { musicId } = toggleLikeSchema.parse(req.body);
  const result = await likeService.toggleLike(req.user!.id, musicId);
  ok(res, result, result.liked ? '已喜欢' : '已取消喜欢');
});

export const isLiked = catchAsync(async (req: Request, res: Response) => {
  const result = await likeService.isLiked(req.user!.id, req.params.musicId);
  ok(res, result);
});
