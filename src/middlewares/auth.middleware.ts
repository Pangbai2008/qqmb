import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { AppError } from '../utils/error';

/**
 * 路由守卫：验证 Bearer token，将用户信息挂到 req.user
 */
export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('未提供有效令牌', 401));
  }

  const token = header.slice(7);
  try {
    req.user = verifyToken(token);
  } catch {
    return next(new AppError('令牌无效或已过期', 401));
  }

  next();
}

/**
 * 路由守卫：要求当前用户为管理员
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return next(new AppError('需要管理员权限', 403));
  }
  next();
}
