
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { Express, Request, Response } from 'express';
import { db } from '../db';

const readFile = promisify(fs.readFile);
const writeFile = promisify(fs.writeFile);
const appendFile = promisify(fs.appendFile);
const access = promisify(fs.access);

// Path to server logs
const LOG_FILE_PATH = path.join(process.cwd(), 'server.log');
// Path to bug log
const BUG_LOG_PATH = path.join(process.cwd(), 'buglog.log');

// Helper to ensure a file exists
async function ensureFile(filePath: string): Promise<void> {
  try {
    await access(filePath, fs.constants.F_OK);
  } catch (error) {
    // File doesn't exist, create it
    await writeFile(filePath, '');
  }
}

// Middleware to check basic auth
function checkDebugAuth(req: Request, res: Response, next: Function) {
  // In a real app, you'd use a proper auth system
  // For now, let's use a simple header-based check for API routes
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Basic ')) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  
  // Extract and decode credentials
  const base64Credentials = authHeader.split(' ')[1];
  const credentials = Buffer.from(base64Credentials, 'base64').toString('utf-8');
  const [username, password] = credentials.split(':');
  
  if (username !== 'ourcasts' || password !== 'ourbass') {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  
  next();
}

export function registerDebugRoutes(app: Express): void {
  // Check server status
  app.get('/api/debug/server-status', checkDebugAuth, async (req, res) => {
    try {
      // Try to connect to the database
      await db.query.users.findFirst();
      res.json({ status: 'up' });
    } catch (error) {
      console.error('Server status check failed:', error);
      res.json({ status: 'down' });
    }
  });
  
  // Get server logs
  app.get('/api/debug/logs', checkDebugAuth, async (req, res) => {
    try {
      await ensureFile(LOG_FILE_PATH);
      
      // Read recent logs - limit to last 1000 lines to avoid performance issues
      const data = await readFile(LOG_FILE_PATH, 'utf-8');
      const lines = data.split('\n');
      const recentLogs = lines.slice(-1000).join('\n');
      
      res.json({ logs: recentLogs });
    } catch (error) {
      console.error('Error reading logs:', error);
      res.status(500).json({ message: 'Failed to read logs' });
    }
  });
  
  // Update logs (remove entries)
  app.put('/api/debug/logs', checkDebugAuth, async (req, res) => {
    try {
      const { logs } = req.body;
      
      if (typeof logs !== 'string') {
        return res.status(400).json({ message: 'Invalid logs format' });
      }
      
      await writeFile(LOG_FILE_PATH, logs);
      res.json({ message: 'Logs updated successfully' });
    } catch (error) {
      console.error('Error updating logs:', error);
      res.status(500).json({ message: 'Failed to update logs' });
    }
  });
  
  // Get bug log
  app.get('/api/debug/buglog', checkDebugAuth, async (req, res) => {
    try {
      await ensureFile(BUG_LOG_PATH);
      const data = await readFile(BUG_LOG_PATH, 'utf-8');
      res.json({ content: data });
    } catch (error) {
      console.error('Error reading bug log:', error);
      res.status(500).json({ message: 'Failed to read bug log' });
    }
  });
  
  // Save to bug log
  app.post('/api/debug/buglog', checkDebugAuth, async (req, res) => {
    try {
      const { content } = req.body;
      
      if (typeof content !== 'string') {
        return res.status(400).json({ message: 'Invalid content format' });
      }
      
      await ensureFile(BUG_LOG_PATH);
      
      // Add timestamp and separator
      const timestamp = new Date().toISOString();
      const entry = `\n------- ${timestamp} -------\n${content}\n`;
      
      await appendFile(BUG_LOG_PATH, entry);
      res.json({ message: 'Content added to bug log' });
    } catch (error) {
      console.error('Error writing to bug log:', error);
      res.status(500).json({ message: 'Failed to write to bug log' });
    }
  });
  
  // Clear bug log
  app.delete('/api/debug/buglog', checkDebugAuth, async (req, res) => {
    try {
      await writeFile(BUG_LOG_PATH, '');
      res.json({ message: 'Bug log cleared successfully' });
    } catch (error) {
      console.error('Error clearing bug log:', error);
      res.status(500).json({ message: 'Failed to clear bug log' });
    }
  });
}
