
import express from 'express';
import { log } from '../vite';

const router = express.Router();

router.post('/api/debug/log', (req, res) => {
  const debugInfo = req.body;
  log(`DEBUG: ${JSON.stringify(debugInfo, null, 2)}`);
  res.json({ ok: true });
});

router.post('/api/debug/suggest-fix', async (req, res) => {
  const { error } = req.body;
  // Here you can integrate with an AI service to generate suggestions
  // For now, returning a simple response
  res.json({ 
    suggestion: `Possible fixes for "${error}":\n1. Check for null/undefined values\n2. Verify API endpoints\n3. Check component props` 
  });
});

export default router;
