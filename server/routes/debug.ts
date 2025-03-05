import { Express, Request, Response } from "express";
import { db } from "../db";
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

const readFile = promisify(fs.readFile);
const writeFile = promisify(fs.writeFile);
const appendFile = promisify(fs.appendFile);

const LOG_FILE_PATH = path.join(process.cwd(), 'server.log');
const BUG_LOG_FILE_PATH = path.join(process.cwd(), 'buglog.log');

// Simple auth middleware for debug routes
const debugAuthMiddleware = (req: Request, res: Response, next: any) => {
  // In a real app, you would check for admin authentication or API key
  // For this simple implementation, we'll allow all requests
  // In production, this should be properly secured
  next();
};

export function registerDebugRoutes(app: Express): void {
  // Check database status
  app.get("/api/debug/status", debugAuthMiddleware, async (req, res) => {
    try {
      // Simple query to check if database is responsive
      await db.execute(sql`SELECT 1`);
      return res.json({ status: "up" });
    } catch (error) {
      console.error("Database status check failed:", error);
      return res.status(500).json({ status: "down", error: String(error) });
    }
  });

  // Get server logs
  app.get("/api/debug/logs", debugAuthMiddleware, async (req, res) => {
    try {
      // Check if log file exists
      if (!fs.existsSync(LOG_FILE_PATH)) {
        return res.json({ logs: [] });
      }

      const logContent = await readFile(LOG_FILE_PATH, 'utf8');
      const logs = logContent.split('\n').filter(line => line.trim() !== '');

      return res.json({ logs });
    } catch (error) {
      console.error("Error reading logs:", error);
      return res.status(500).json({ error: "Failed to read logs" });
    }
  });

  // Save selected logs to buglog.log
  app.post("/api/debug/logs/save", debugAuthMiddleware, async (req, res) => {
    try {
      const { logs } = req.body;

      if (!Array.isArray(logs)) {
        return res.status(400).json({ error: "Invalid request. Expected logs array." });
      }

      const timestamp = new Date().toISOString();
      const logEntry = logs.map(log => `[${timestamp}] ${log}`).join('\n') + '\n\n';

      await appendFile(BUG_LOG_FILE_PATH, logEntry);

      return res.json({ success: true });
    } catch (error) {
      console.error("Error saving logs:", error);
      return res.status(500).json({ error: "Failed to save logs" });
    }
  });

  // Clear server logs
  app.post("/api/debug/logs/clear", debugAuthMiddleware, async (req, res) => {
    try {
      await writeFile(LOG_FILE_PATH, '');
      return res.json({ success: true });
    } catch (error) {
      console.error("Error clearing logs:", error);
      return res.status(500).json({ error: "Failed to clear logs" });
    }
  });

  // Get bug logs
  app.get("/api/debug/buglogs", debugAuthMiddleware, async (req, res) => {
    try {
      // Check if bug log file exists
      if (!fs.existsSync(BUG_LOG_FILE_PATH)) {
        return res.json({ logs: [] });
      }

      const logContent = await readFile(BUG_LOG_FILE_PATH, 'utf8');
      const logs = logContent.split('\n').filter(line => line.trim() !== '');

      return res.json({ logs });
    } catch (error) {
      console.error("Error reading bug logs:", error);
      return res.status(500).json({ error: "Failed to read bug logs" });
    }
  });

  // Clear bug logs
  app.post("/api/debug/buglogs/clear", debugAuthMiddleware, async (req, res) => {
    try {
      await writeFile(BUG_LOG_FILE_PATH, '');
      return res.json({ success: true });
    } catch (error) {
      console.error("Error clearing bug logs:", error);
      return res.status(500).json({ error: "Failed to clear bug logs" });
    }
  });
}