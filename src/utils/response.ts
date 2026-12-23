import { Response } from 'express';

/**
 * 统一成功响应（200）
 */
export function ok(res: Response, data?: unknown, message?: string) {
  const body: Record<string, unknown> = {};
  if (data !== undefined) body.data = data;
  if (message !== undefined) body.message = message;
  return res.status(200).json(body);
}

/**
 * 统一创建成功响应（201）
 */
export function created(res: Response, data?: unknown, message?: string) {
  const body: Record<string, unknown> = {};
  if (data !== undefined) body.data = data;
  if (message !== undefined) body.message = message;
  return res.status(201).json(body);
}
