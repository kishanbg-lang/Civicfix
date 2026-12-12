import { Router } from 'express';
import {
  verifyAuthToken,
  requireAdmin,
} from '../middleware/authMiddleware.js';
import {
  createComplaintHandler,
  getMyComplaintsHandler,
  getComplaintByIdHandler,
  updateComplaintStatusHandler,
} from '../controllers/complaintController.js';

const router = Router();

router.use(verifyAuthToken);

router.post('/', createComplaintHandler);
router.get('/my', getMyComplaintsHandler);
router.get('/:id', getComplaintByIdHandler);
router.patch('/:id/status', requireAdmin, updateComplaintStatusHandler);

export default router;
