import express from 'express';
import debugRoutes from './debug';

const router = express.Router();
router.use('/debug', debugRoutes);

export default router;