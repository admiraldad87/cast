import { Router } from 'express';

const router = Router();

router.get('/api/test-test', async (req, res) => {
  try {
    // Add your data fetching logic here
    res.json({ message: 'Hello from test-test API' });
  } catch (error) {
    console.error(`Error in test-test API:`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;