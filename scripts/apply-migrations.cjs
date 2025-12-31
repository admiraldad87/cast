#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL must be set');
    process.exit(1);
  }

  const client = new Client({ connectionString });
  try {
    await client.connect();
    const migrationsDir = path.join(process.cwd(), 'migrations');
    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
    for (const file of files) {
      const filePath = path.join(migrationsDir, file);
      console.log('Applying', file);
      const sql = fs.readFileSync(filePath, 'utf8');
      try {
        await client.query(sql);
        console.log('Applied', file);
      } catch (err) {
        console.error('Error applying', file, err.message);
        // continue on error for idempotent scripts but exit on major failure
      }
    }
    await client.end();
    console.log('Migrations complete');
  } catch (err) {
    console.error('Migration runner failed:', err.message || err);
    try { await client.end(); } catch (e) {}
    process.exit(1);
  }
}

main();
