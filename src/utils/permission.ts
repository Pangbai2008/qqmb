import { AppError } from './error';

/**
 * 断言：当前用户是资源拥有者或管理员，否则抛 403
 */
export function assertOwnerOrAdmin(
  currentUserId: string,
  resourceOwnerId: string,
  currentRole: 'USER' | 'ADMIN'
) {
  if (currentRole === 'ADMIN') return;
  if (currentUserId === resourceOwnerId) return;
  throw new AppError('无权操作他人资源', 403);
}
