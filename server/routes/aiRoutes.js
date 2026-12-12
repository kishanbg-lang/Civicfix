import { Router } from 'express';
import { verifyAuthToken } from '../middleware/authMiddleware.js';
import { analyzeComplaintHandler } from '../controllers/aiController.js';

const router = Router();

router.use(verifyAuthToken);

router.post('/analyze-complaint', analyzeComplaintHandler);

export default router;
