import { Request, Response } from 'express';
import { catchAsync } from '../../utils/error';
import { ok } from '../../utils/response';
import { assertOwnerOrAdmin } from '../../utils/permission';
import { AppError } from '../../utils/error';
import { batchDeleteUserSchema, changePasswordSchema, changeRoleSchema, updateUserSchema } from './user.schema';
import * as userService from './user.service';

export const listUsers = catchAsync(async (_req: Request, res: Response) => {
  const users = await userService.listUsers();
  ok(res, users);
});

export const getUser = catchAsync(async (req: Request, res: Response) => {
  // /users/me 路由没有 :id 参数，此时 req.params.id 为 undefined
  const paramId = req.params.id;

  // 没带 id（即 /me）：直接返回当前登录用户
  if (!paramId) {
    const self = await userService.getUserById(req.user!.id);
    return ok(res, self);
  }

  // 任意登录用户都可以查看他人的公开资料（音乐家主页）
  const user = await userService.getUserById(paramId);
  ok(res, user);
});

export const updateUser = catchAsync(async (req: Request, res: Response) => {
  assertOwnerOrAdmin(req.user!.id, req.params.id, req.user!.role);
  const input = updateUserSchema.parse(req.body);
  const user = await userService.updateUser(req.params.id, input);
  ok(res, user, '资料更新成功');
});

export const changeRole = catchAsync(async (req: Request, res: Response) => {
  const input = changeRoleSchema.parse(req.body);
  const user = await userService.changeRole(req.params.id, input);
  ok(res, user, '角色修改成功');
});

export const changePassword = catchAsync(async (req: Request, res: Response) => {
  const input = changePasswordSchema.parse(req.body);
  const isAdmin = req.user!.role === 'ADMIN';
  const isSelf = req.user!.id === req.params.id;

  if (!isAdmin && !isSelf) {
    throw new AppError('无权修改他人密码', 403);
  }

  await userService.changePassword(req.params.id, isAdmin, input.currentPassword, input.newPassword);
  ok(res, undefined, '密码修改成功');
});

export const removeUser = catchAsync(async (req: Request, res: Response) => {
  await userService.removeUser(req.params.id);
  ok(res, undefined, '用户已删除');
});

export const removeUsersBatch = catchAsync(async (req: Request, res: Response) => {
  const input = batchDeleteUserSchema.parse(req.body);
  const count = await userService.removeUsersBatch(input.ids);
  ok(res, { count }, `已删除 ${count} 个用户`);
});
