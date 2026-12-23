import { Request, Response } from 'express';
import { catchAsync } from '../../utils/error';
import { ok, created } from '../../utils/response';
import { createTagSchema, updateTagSchema } from './tag.schema';
import * as tagService from './tag.service';

export const listTags = catchAsync(async (_req: Request, res: Response) => {
  const tags = await tagService.listTags();
  ok(res, tags);
});

export const getTag = catchAsync(async (req: Request, res: Response) => {
  const tag = await tagService.getTagById(req.params.id);
  ok(res, tag);
});

export const createTag = catchAsync(async (req: Request, res: Response) => {
  const input = createTagSchema.parse(req.body);
  const tag = await tagService.createTag(input);
  created(res, tag, '标签创建成功');
});

export const updateTag = catchAsync(async (req: Request, res: Response) => {
  const input = updateTagSchema.parse(req.body);
  const tag = await tagService.updateTag(req.params.id, input);
  ok(res, tag, '标签更新成功');
});

export const deleteTag = catchAsync(async (req: Request, res: Response) => {
  await tagService.deleteTag(req.params.id);
  ok(res, undefined, '标签删除成功');
});
