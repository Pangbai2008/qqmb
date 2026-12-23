import express from 'express';

const router = express.Router();

router.use(express.static('uploads'));

export default router;
