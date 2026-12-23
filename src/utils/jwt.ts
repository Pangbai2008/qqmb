import jwt from 'jsonwebtoken';

export interface JwtPayload {
  id: string;
  username: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export function signToken(payload: JwtPayload): string {
  const secret = process.env.JWT_SECRET!;
  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];
  return jwt.sign(payload, secret, { expiresIn });
}

export function verifyToken(token: string): JwtPayload {
  const secret = process.env.JWT_SECRET!;
  return jwt.verify(token, secret) as JwtPayload;
}
