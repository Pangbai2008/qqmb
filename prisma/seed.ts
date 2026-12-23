import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const defaultTags = [
  '流行',
  '摇滚',
  '民谣',
  '电子',
  '古典',
  '爵士',
  'R&B',
  '嘻哈',
  '金属',
  '独立',
];

const sampleMusics = [
  {
    title: '晨光',
    artist: '林晚',
    url: 'https://example.com/music/1.mp3',
    tags: ['流行', '民谣'],
  },
  {
    title: '城市夜行',
    artist: '霓虹乐队',
    url: 'https://example.com/music/2.mp3',
    tags: ['摇滚', '独立'],
  },
  {
    title: '电音浪潮',
    artist: 'DJ Wave',
    url: 'https://example.com/music/3.mp3',
    tags: ['电子', 'R&B'],
  },
];

async function main() {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const email = process.env.ADMIN_EMAIL || 'admin@qq-music.local';
  const password = process.env.ADMIN_PASSWORD || 'admin123456';

  const hashedPassword = await bcrypt.hash(password, 10);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      role: 'ADMIN' as const,
      password: hashedPassword,
      username,
    },
    create: {
      username,
      email,
      password: hashedPassword,
      role: 'ADMIN' as const,
    },
  });

  for (const name of defaultTags) {
    await prisma.tag.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const tagByName = async (name: string) => {
    const tag = await prisma.tag.findUniqueOrThrow({ where: { name } });
    return tag.id;
  };

  for (const sample of sampleMusics) {
    const title = `${sample.title}（示例）`;
    const existing = await prisma.music.findFirst({ where: { title } });
    if (existing) continue;

    const tagIds = await Promise.all(sample.tags.map(tagByName));
    await prisma.music.create({
      data: {
        title,
        artist: sample.artist,
        url: sample.url,
        userId: admin.id,
        tags: { create: tagIds.map((tagId) => ({ tagId })) },
      },
    });
  }

  console.log(`✅ 管理员账号已初始化：${username} / ${email} / ${password}`);
  console.log(`✅ 默认标签已初始化：${defaultTags.join('、')}`);
}

main()
  .catch((err) => {
    console.error('❌ seed 失败：', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
