import { Router } from 'express';
import {
  listComplaintsHandler,
  createComplaintHandler,
} from '../controllers/complaintController.js';

const router = Router();

router.get('/', listComplaintsHandler);
router.post('/', createComplaintHandler);

export default router;
