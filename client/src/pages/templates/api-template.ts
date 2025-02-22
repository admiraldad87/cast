
import express from 'express';
import { db } from '../../db';
import { checkPermission } from '../middleware/check-permission';

const router = express.Router();

// GET endpoint template
router.get('/api/template', checkPermission('template'), async (req, res) => {
  try {
    // Your GET logic here
    res.json({ message: 'Success' });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST endpoint template
router.post('/api/template', checkPermission('template'), async (req, res) => {
  try {
    const { data } = req.body;
    // Your POST logic here
    res.json({ message: 'Created successfully' });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
