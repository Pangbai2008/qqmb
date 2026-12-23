import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middlewares/auth.middleware';
import * as musicController from './music.controller';

const router = Router();

// 公开接口
router.get('/', musicController.listMusics);

// 需登录接口（/my、/batch 必须在 /:id 之前）
router.get('/my', authenticate, musicController.listMyMusics);
router.delete('/batch', authenticate, requireAdmin, musicController.deleteMusicsBatch);
router.get('/:id', musicController.getMusic);
router.post('/', authenticate, musicController.createMusic);
router.patch('/:id', authenticate, musicController.updateMusic);
router.delete('/:id', authenticate, musicController.deleteMusic);

export default router;
