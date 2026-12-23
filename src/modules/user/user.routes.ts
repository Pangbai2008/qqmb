import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middlewares/auth.middleware';
import * as userController from './user.controller';

const router = Router();

router.use(authenticate);

// 管理员专属接口（放在 /:id 之前）
router.get('/', requireAdmin, userController.listUsers);
router.patch('/:id/role', requireAdmin, userController.changeRole);
router.delete('/batch', requireAdmin, userController.removeUsersBatch);
router.delete('/:id', requireAdmin, userController.removeUser);

// 本人或管理员
router.patch('/:id', userController.updateUser);
router.patch('/:id/password', userController.changePassword);

// 查自己（:id 可为 me）或管理员查任意用户
router.get('/me', userController.getUser);
router.get('/:id', userController.getUser);

export default router;
