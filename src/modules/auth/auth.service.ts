import prisma from '../../lib/prisma';
import { hashPassword, comparePassword } from '../../utils/password';
import { AppError } from '../../utils/error';
import { USER_PUBLIC_SELECT } from '../../lib/prisma-selects';
import { LoginInput, RegisterInput } from './auth.schema';
import { signToken, JwtPayload } from '../../utils/jwt';

export async function register(input: RegisterInput) {
  const { username, email, password } = input;

  const existingUser = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
  });

  if (existingUser) {
    throw new AppError('用户名或邮箱已被注册', 409);
  }

  const hashedPassword = await hashPassword(password);

  const user = await prisma.user.create({
    data: { username, email, password: hashedPassword },
    select: USER_PUBLIC_SELECT,
  });

  return user;
}

export async function login(input: LoginInput) {
  const { identifier, password } = input;

  const user = await prisma.user.findFirst({
    where: { OR: [{ username: identifier }, { email: identifier }] },
    select: { ...USER_PUBLIC_SELECT, password: true },
  });

  if (!user) {
    throw new AppError('用户名/邮箱或密码错误', 401);
  }

  const { password: hashedPassword, ...publicUser } = user;

  const valid = await comparePassword(password, hashedPassword);
  if (!valid) {
    throw new AppError('用户名/邮箱或密码错误', 401);
  }

  const payload: JwtPayload = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
  };

  const token = signToken(payload);

  return { token, user: publicUser };
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: USER_PUBLIC_SELECT,
  });
  if (!user) throw new AppError('用户不存在', 404);
  return user;
}
