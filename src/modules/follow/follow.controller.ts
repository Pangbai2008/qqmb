import { Request, Response } from 'express';
import { catchAsync } from '../../utils/error';
import { ok } from '../../utils/response';
import { toggleFollowSchema } from './follow.schema';
import * as followService from './follow.service';

export const toggleFollow = catchAsync(async (req: Request, res: Response) => {
  const { userId } = toggleFollowSchema.parse(req.body);
  const result = await followService.toggleFollow(req.user!.id, userId);
  ok(res, result, result.following ? '已关注' : '已取消关注');
});

export const listMyFollowers = catchAsync(async (req: Request, res: Response) => {
  const followers = await followService.listFollowers(req.user!.id);
  ok(res, followers);
});

export const listMyFollowing = catchAsync(async (req: Request, res: Response) => {
  const following = await followService.listFollowing(req.user!.id);
  ok(res, following);
});

export const checkFollow = catchAsync(async (req: Request, res: Response) => {
  const result = await followService.isFollowing(req.user!.id, req.params.userId);
  ok(res, result);
});
