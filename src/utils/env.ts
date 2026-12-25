import { AppError } from './error';

const REQUIRED_VARS = ['DATABASE_URL', 'JWT_SECRET', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY'] as const;

export function validateEnv() {
  for (const key of REQUIRED_VARS) {
    if (!process.env[key]) {
      throw new AppError(`缺少必要环境变量：${key}`, 500);
    }
  }
  console.log('✅ 环境变量校验通过');
}

/**
 * 解析 CORS 白名单（CORS_ORIGINS，逗号分隔）。
 * 未配置时本地开发默认放行 http://localhost:5173（Vite 默认端口）。
 * 同域反代部署时浏览器不发起跨域请求，可留空。
 */
export function parseAllowedOrigins(): string[] | false {
  const raw = process.env.CORS_ORIGINS?.trim();
  if (!raw) {
    const isDev = process.env.NODE_ENV !== 'production';
    return isDev ? ['http://localhost:5173'] : false;
  }
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

