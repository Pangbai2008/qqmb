import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import * as commentController from './comment.controller';

const router = Router();

// 查询某音乐的评论列表（公开）
router.get('/', commentController.listComments);

// 以下接口需要登录
router.use(authenticate);

router.post('/', commentController.createComment);
router.post('/like/toggle', commentController.toggleCommentLike);
router.post('/delete', commentController.deleteComment);

export default router;
