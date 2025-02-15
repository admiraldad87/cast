
import { Router } from 'express';

const router = Router();

router.get('/api/CreatePage', async (req, res) => {
  // Fetch data for CreatePage here
  res.json({ message: 'Data for CreatePage' });
});

export default router;
