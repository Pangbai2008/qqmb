import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import * as messageController from './message.controller';

const router = Router();

// 所有信息接口均需登录
router.use(authenticate);

// 查询当前用户的信息列表 + 未读数
router.get('/', messageController.listMessages);

// 标记单条已读
router.post('/read', messageController.markMessageRead);

// 全部已读
router.post('/read-all', messageController.markAllMessagesRead);

// 清除已读
router.post('/clear-read', messageController.clearReadMessages);

// 删除单条信息
router.post('/delete', messageController.deleteMessage);

export default router;
