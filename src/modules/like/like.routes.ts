import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middlewares/auth.middleware';
import * as likeController from './like.controller';

const router = Router();

router.use(authenticate);

router.get('/', likeController.listMyLikes);
router.get('/all', requireAdmin, likeController.listAllLikes);
router.post('/toggle', likeController.toggleLike);
router.get('/check/:musicId', likeController.isLiked);

export default router;
