import { Response, NextFunction, Request } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

/**
 * 业务错误，带 HTTP 状态码
 */
export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

/**
 * 包装 async 路由函数，自动捕获异常并调用 next(err)
 */
export function catchAsync(
  fn: (req: Request, res: Response) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
}

/**
 * 全局错误处理中间件，放在所有路由之后挂载
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  // Zod 校验错误
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: err.errors[0]?.message || '参数校验失败',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  // 自定义 AppError
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  // Prisma 已知错误码
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: '记录不存在' });
    }
    if (err.code === 'P2002') {
      return res.status(409).json({ error: '数据冲突：已存在唯一键' });
    }
    if (err.code === 'P2003') {
      return res.status(409).json({ error: '数据冲突：外键约束失败' });
    }
  }

  // 普通 Error
  if (err instanceof Error) {
    return res.status(400).json({ error: err.message });
  }

  // 兜底 500
  return res.status(500).json({ error: '服务器内部错误' });
}
