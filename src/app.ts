import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { AppError, errorHandler } from './utils/error';
import { parseAllowedOrigins } from './utils/env';
import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/user/user.routes';
import musicRoutes from './modules/music/music.routes';
import likeRoutes from './modules/like/like.routes';
import tagRoutes from './modules/tag/tag.routes';
import followRoutes from './modules/follow/follow.routes';
import commentRoutes from './modules/comment/comment.routes';
import messageRoutes from './modules/message/message.routes';
import reportRoutes from './modules/report/report.routes';
import { registerUploadModule } from './modules/upload/upload.module';

const app = express();

// 安全中间件
app.use(helmet());
// CORS 白名单：CORS_ORIGINS 逗号分隔前端来源（含协议），未配置时本地开发默认 http://localhost:5173，同域反代生产环境可留空
app.use(
  cors({
    origin: parseAllowedOrigins(),
  })
);
app.use(express.json());
app.use(morgan('dev'));

// 全局限流：15 分钟 1000 次
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: '请求过于频繁，请稍后再试' },
});
app.use(globalLimiter);

// 健康检查
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/musics', musicRoutes);
app.use('/api/likes', likeRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/follows', followRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reports', reportRoutes);

// 文件上传
registerUploadModule(app);

// 404 处理
app.use((_req, _res, next) => {
  next(new AppError('接口不存在', 404));
});

// 统一错误处理（放在最后）
app.use(errorHandler);

export default app;
