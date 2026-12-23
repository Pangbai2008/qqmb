import { Request, Response } from 'express';
import { catchAsync } from '../../utils/error';
import { ok, created } from '../../utils/response';
import { registerSchema, loginSchema } from './auth.schema';
import * as authService from './auth.service';

export const register = catchAsync(async (req: Request, res: Response) => {
  const input = registerSchema.parse(req.body);
  const user = await authService.register(input);
  created(res, user, '注册成功');
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const input = loginSchema.parse(req.body);
  const result = await authService.login(input);
  ok(res, result, '登录成功');
});

export const getMe = catchAsync(async (req: Request, res: Response) => {
  const user = await authService.getMe(req.user!.id);
  ok(res, user);
});
