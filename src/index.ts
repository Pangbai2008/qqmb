import dotenv from 'dotenv';
dotenv.config();

import { validateEnv } from './utils/env';
import prisma from './lib/prisma';
import app from './app';

async function main() {
  validateEnv();

  await prisma.$connect();
  console.log('✅ 数据库连接成功');

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`🚀 Server running at http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error('❌ 启动失败：', err);
  process.exit(1);
});
