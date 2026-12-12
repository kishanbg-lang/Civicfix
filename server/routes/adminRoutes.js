import { Router } from 'express';
import {
  verifyAuthToken,
  requireAdmin,
} from '../middleware/authMiddleware.js';
import { getAdminComplaintsHandler } from '../controllers/complaintController.js';

const router = Router();

router.use(verifyAuthToken, requireAdmin);

router.get('/complaints', getAdminComplaintsHandler);

export default router;
