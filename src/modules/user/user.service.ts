import prisma from '../../lib/prisma';
import { USER_PUBLIC_SELECT } from '../../lib/prisma-selects';
import { AppError } from '../../utils/error';
import { hashPassword, comparePassword } from '../../utils/password';
import { ChangeRoleInput, UpdateUserInput } from './user.schema';

export async function listUsers() {
  return prisma.user.findMany({ select: USER_PUBLIC_SELECT });
}

export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: USER_PUBLIC_SELECT,
  });
  if (!user) throw new AppError('用户不存在', 404);
  return user;
}

export async function updateUser(id: string, input: UpdateUserInput) {
  await prisma.user.findUnique({ where: { id } }); // 验证存在
  const data: Record<string, unknown> = {};
  if (input.username) data.username = input.username;
  if (input.email) data.email = input.email;
  if (input.avatar !== undefined) data.avatar = input.avatar || null;

  return prisma.user.update({
    where: { id },
    data,
    select: USER_PUBLIC_SELECT,
  });
}

export async function changeRole(id: string, input: ChangeRoleInput) {
  await prisma.user.findUnique({ where: { id } });
  return prisma.user.update({
    where: { id },
    data: { role: input.role },
    select: USER_PUBLIC_SELECT,
  });
}

export async function changePassword(
  id: string,
  isAdmin: boolean,
  currentPassword: string | undefined,
  newPassword: string
) {
  if (!isAdmin) {
    if (!currentPassword) {
      throw new AppError('本人修改密码必须提供 currentPassword', 400);
    }
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppError('用户不存在', 404);
    const valid = await comparePassword(currentPassword, user.password);
    if (!valid) throw new AppError('旧密码错误', 400);
  }

  const hashed = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id },
    data: { password: hashed },
  });
}

export async function removeUser(id: string) {
  await prisma.user.findUnique({ where: { id } });
  await prisma.user.delete({ where: { id } });
}

export async function removeUsersBatch(ids: string[]) {
  const result = await prisma.user.deleteMany({ where: { id: { in: ids } } });
  return result.count;
}
