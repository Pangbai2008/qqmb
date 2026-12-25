/**
 * 一次性迁移脚本：
 * 1. 将本地 uploads/ 目录下的文件上传到 Supabase Storage 的 bucket
 * 2. 将数据库中所有形如 /uploads/xxx 的引用更新为完整公网 URL
 *
 * 运行方式：pnpm tsx prisma/migrate-uploads.ts
 */
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false } }
  );
  const bucket = process.env.SUPABASE_BUCKET || 'uploads';

  // 1. 上传本地文件
  const dir = path.join(process.cwd(), 'uploads');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
  const { data } = supabase.storage.from(bucket).getPublicUrl('');
  const publicPrefix = data.publicUrl.replace(/\/$/, ''); // .../public/uploads
  const toUrl = (p: string) =>
    p.startsWith('/uploads/') ? `${publicPrefix}/${p.slice('/uploads/'.length)}` : p;

  for (const name of files) {
    const buf = fs.readFileSync(path.join(dir, name));
    const { error } = await supabase.storage
      .from(bucket)
      .upload(name, buf, { upsert: true });
    if (error) throw new Error(`上传 ${name} 失败: ${error.message}`);
    console.log('✅ uploaded:', name);
  }

  // 2. 更新数据库引用
  const musics = await prisma.music.findMany({
    where: {
      OR: [
        { url: { startsWith: '/uploads/' } },
        { cover: { startsWith: '/uploads/' } },
      ],
    },
  });
  for (const m of musics) {
    await prisma.music.update({
      where: { id: m.id },
      data: {
        url: m.url ? toUrl(m.url) : m.url,
        cover: m.cover ? toUrl(m.cover) : m.cover,
      },
    });
  }
  console.log(`✅ updated ${musics.length} music(s)`);

  const users = await prisma.user.findMany({ where: { avatar: { startsWith: '/uploads/' } } });
  for (const u of users) {
    await prisma.user.update({ where: { id: u.id }, data: { avatar: toUrl(u.avatar!) } });
  }
  console.log(`✅ updated ${users.length} user(s)`);

  const reports = await prisma.report.findMany({ where: { imageUrl: { startsWith: '/uploads/' } } });
  for (const r of reports) {
    await prisma.report.update({ where: { id: r.id }, data: { imageUrl: toUrl(r.imageUrl!) } });
  }
  console.log(`✅ updated ${reports.length} report(s)`);

  console.log('🎉 迁移完成');
}

main()
  .catch((err) => {
    console.error('❌ 迁移失败:', err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
