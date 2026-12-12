import { Router } from 'express';
import { verifyAuthToken } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/me', verifyAuthToken, (req, res) => {
  res.status(200).json({ user: req.user });
});

export default router;
