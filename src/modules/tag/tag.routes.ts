import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middlewares/auth.middleware';
import * as tagController from './tag.controller';

const router = Router();

// 公开接口
router.get('/', tagController.listTags);
router.get('/:id', tagController.getTag);

// 需登录接口（普通用户可建）
router.post('/', authenticate, tagController.createTag);

// 管理员接口（修改/删除标签）
router.patch('/:id', authenticate, requireAdmin, tagController.updateTag);
router.delete('/:id', authenticate, requireAdmin, tagController.deleteTag);

export default router;
