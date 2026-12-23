import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middlewares/auth.middleware';
import * as reportController from './report.controller';

const router = Router();

// 所有举报接口均需登录
router.use(authenticate);

// 用户提交举报 / 查看我的举报
router.post('/', reportController.createReport);
router.get('/mine', reportController.listMyReports);

// 管理员：举报处理（放在 /mine 之前不影响，路径不同）
router.get('/admin/pending-count', requireAdmin, reportController.adminPendingCount);
router.get('/admin', requireAdmin, reportController.adminListReports);
router.post('/admin/:id/confirm', requireAdmin, reportController.adminConfirmReport);
router.post('/admin/:id/restore', requireAdmin, reportController.adminRestoreReport);
router.post('/admin/:id/mute', requireAdmin, reportController.adminMuteUser);
router.post('/admin/:id/ban', requireAdmin, reportController.adminBanUser);
router.post('/admin/:id/revoke', requireAdmin, reportController.adminRevokeReport);

export default router;
