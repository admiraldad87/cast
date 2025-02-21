
import express from 'express';
import { isAdmin } from '../../middleware/auth';

const router = express.Router();

// In-memory storage for debug logs (you might want to move this to a database in production)
let debugLogs: any[] = [];

// Endpoint to store debug logs
router.post('/logs', isAdmin, (req, res) => {
  const logEntry = {
    ...req.body,
    timestamp: new Date().toISOString()
  };
  debugLogs.unshift(logEntry); // Add to beginning of array
  
  // Keep only last 1000 logs
  if (debugLogs.length > 1000) {
    debugLogs = debugLogs.slice(0, 1000);
  }
  
  res.json({ success: true });
});

// Endpoint to retrieve debug logs
router.get('/logs', isAdmin, (req, res) => {
  res.json(debugLogs);
});

export default router;
