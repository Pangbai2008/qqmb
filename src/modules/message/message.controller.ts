import { Request, Response } from 'express';
import { catchAsync } from '../../utils/error';
import { ok } from '../../utils/response';
import { listMessageQuerySchema, messageActionSchema } from './message.schema';
import * as messageService from './message.service';

export const listMessages = catchAsync(async (req: Request, res: Response) => {
  const { limit } = listMessageQuerySchema.parse(req.query);
  const list = await messageService.listMessages(req.user!.id, limit);
  const unreadCount = await messageService.countUnread(req.user!.id);
  ok(res, { list, unreadCount });
});

export const markMessageRead = catchAsync(async (req: Request, res: Response) => {
  const { messageId } = messageActionSchema.parse(req.body);
  const result = await messageService.markRead(req.user!.id, messageId);
  ok(res, result, '已标记为已读');
});

export const markAllMessagesRead = catchAsync(async (req: Request, res: Response) => {
  const result = await messageService.markAllRead(req.user!.id);
  ok(res, result, '已全部标记为已读');
});

export const clearReadMessages = catchAsync(async (req: Request, res: Response) => {
  const result = await messageService.clearRead(req.user!.id);
  const unreadCount = await messageService.countUnread(req.user!.id);
  ok(res, { ...result, unreadCount }, '已清除已读信息');
});

export const deleteMessage = catchAsync(async (req: Request, res: Response) => {
  const { messageId } = messageActionSchema.parse(req.body);
  const result = await messageService.deleteMessage(req.user!.id, messageId);
  ok(res, result, '删除成功');
});
