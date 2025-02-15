import { Router } from 'express';

const router = Router();

import CreatePageRoute from './CreatePage';
router.use(CreatePageRoute);

import test1Route from './test1';
router.use(test1Route);

export default router;