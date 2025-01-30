import path from 'path';
import fs from 'fs/promises';
import cron from 'node-cron';
import { fileURLToPath } from 'url';
import { neon } from '@neondatabase/serverless';
import Database from 'better-sqlite3';
import { db } from '@db';
import { getDatabaseType } from '@db';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BACKUP_DIR = path.join(__dirname, '../data/backups');
const SQLITE_DB_PATH = path.join(__dirname, '../data/fallback.db');

export class BackupManager {
  private static instance: BackupManager;
  private lastBackupPath: string | null = null;

  private constructor() {
    // Ensure backup directory exists
    fs.mkdir(BACKUP_DIR, { recursive: true }).catch(console.error);
  }

  static getInstance(): BackupManager {
    if (!BackupManager.instance) {
      BackupManager.instance = new BackupManager();
    }
    return BackupManager.instance;
  }

  async createBackup(): Promise<string | null> {
    try {
      console.log('Starting database backup...');
      
      if (getDatabaseType() !== 'neon') {
        console.log('Not running on Neon database, skipping backup');
        return null;
      }

      if (!process.env.DATABASE_URL) {
        throw new Error('DATABASE_URL not set');
      }

      // Create SQL client
      const sql = neon(process.env.DATABASE_URL);
      
      // Get all table data
      const tables = await sql`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public'
      `;

      const backupData: Record<string, any[]> = {};

      // Backup each table
      for (const { table_name } of tables) {
        const rows = await sql`SELECT * FROM ${sql(table_name)}`;
        backupData[table_name] = rows;
      }

      // Create backup file
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupPath = path.join(BACKUP_DIR, `backup-${timestamp}.json`);
      
      await fs.writeFile(backupPath, JSON.stringify(backupData, null, 2));
      this.lastBackupPath = backupPath;

      console.log(`Backup created successfully at ${backupPath}`);
      return backupPath;
    } catch (error) {
      console.error('Failed to create backup:', error);
      return null;
    }
  }

  async restoreLatestBackup(): Promise<boolean> {
    try {
      // Get the latest backup file
      const backupFiles = await fs.readdir(BACKUP_DIR);
      const latestBackup = backupFiles
        .filter(f => f.startsWith('backup-') && f.endsWith('.json'))
        .sort()
        .pop();

      if (!latestBackup) {
        console.log('No backup files found');
        return false;
      }

      const backupPath = path.join(BACKUP_DIR, latestBackup);
      const backupData = JSON.parse(
        await fs.readFile(backupPath, 'utf-8')
      );

      // Create new SQLite database
      const sqlite = new Database(SQLITE_DB_PATH);

      // Restore each table
      for (const [table, rows] of Object.entries(backupData)) {
        if (!Array.isArray(rows) || rows.length === 0) continue;

        // Create table
        const columns = Object.keys(rows[0])
          .map(col => `${col} TEXT`)
          .join(', ');
        
        sqlite.exec(`
          CREATE TABLE IF NOT EXISTS ${table} (
            ${columns}
          )
        `);

        // Insert data
        const stmt = sqlite.prepare(
          `INSERT INTO ${table} (${Object.keys(rows[0]).join(', ')}) 
           VALUES (${Object.keys(rows[0]).map(() => '?').join(', ')})`
        );

        const insertMany = sqlite.transaction((items: any[]) => {
          for (const item of items) stmt.run(Object.values(item));
        });

        insertMany(rows);
      }

      sqlite.close();
      console.log('Backup restored successfully');
      return true;
    } catch (error) {
      console.error('Failed to restore backup:', error);
      return false;
    }
  }

  setupNightlyBackup() {
    // Schedule backup for 10 PM EST (3 AM UTC)
    cron.schedule('0 3 * * *', async () => {
      console.log('Starting scheduled nightly backup...');
      await this.createBackup();
    });

    console.log('Nightly backup scheduled for 10 PM EST');
  }
}

// Export singleton instance
export const backupManager = BackupManager.getInstance();
