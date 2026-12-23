import { Request, Response } from 'express';
import { catchAsync } from '../../utils/error';
import { ok, created } from '../../utils/response';
import { createCommentSchema, listCommentQuerySchema, toggleCommentLikeSchema, deleteCommentSchema } from './comment.schema';
import * as commentService from './comment.service';

export const listComments = catchAsync(async (req: Request, res: Response) => {
  const { musicId } = listCommentQuerySchema.parse(req.query);
  const comments = await commentService.listComments(musicId);
  ok(res, comments);
});

export const createComment = catchAsync(async (req: Request, res: Response) => {
  const input = createCommentSchema.parse(req.body);
  const comment = await commentService.createComment(input, req.user!.id);
  created(res, comment, '评论成功');
});

export const toggleCommentLike = catchAsync(async (req: Request, res: Response) => {
  const { commentId } = toggleCommentLikeSchema.parse(req.body);
  const result = await commentService.toggleCommentLike(req.user!.id, commentId);
  ok(res, result, result.liked ? '已点赞' : '已取消点赞');
});

export const deleteComment = catchAsync(async (req: Request, res: Response) => {
  const { commentId } = deleteCommentSchema.parse(req.body);
  const result = await commentService.deleteComment(req.user!.id, commentId);
  ok(res, result, '删除成功');
});
