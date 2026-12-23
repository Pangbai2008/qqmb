import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import * as followController from './follow.controller';

const router = Router();

router.use(authenticate);

router.post('/toggle', followController.toggleFollow);
router.get('/followers', followController.listMyFollowers);
router.get('/following', followController.listMyFollowing);
router.get('/check/:userId', followController.checkFollow);

export default router;
