
import { Router } from 'express';

const router = Router();

router.get('/api/test1', async (req, res) => {
  // Fetch data for test1 here
  res.json({ message: 'Data for test1' });
});

export default router;
