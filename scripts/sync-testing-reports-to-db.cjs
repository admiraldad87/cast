#!/usr/bin/env node
const fs = require('fs/promises');
const path = require('path');
const pg = require('pg');

async function main() {
  const reportsDir = path.join(process.cwd(), 'testing-reports');
  const connectionString = process.env.DATABASE_URL || null;

  const clientConfig = connectionString
    ? { connectionString }
    : {
        host: process.env.PGHOST || 'localhost',
        port: parseInt(process.env.PGPORT || '5432', 10),
        database: process.env.PGDATABASE || 'ourcasts',
        user: process.env.PGUSER || 'ourcasts',
        password: process.env.PGPASSWORD || 'QWasZX123!'
      };

  const client = new pg.Client(clientConfig);

  try {
    await client.connect();

    const files = await fs.readdir(reportsDir);
    const jsonFiles = files.filter(f => f.endsWith('.json'));

    for (const file of jsonFiles) {
      try {
        const content = await fs.readFile(path.join(reportsDir, file), 'utf-8');
        const report = JSON.parse(content);

        // Determine reportId
        const reportId = report.id || file.replace(/\.json$/i, '');
        const timestamp = report.timestamp || new Date().toISOString();
        const testType = report.testType || report.test_type || 'unknown';
        const instructions = report.testConfig?.instructions || report.instructions || null;
        const bugsFound = report.bugs ? report.bugs.length : (report.bugSummary?.total || 0);
        const totalTests = report.summary?.totalTests || report.totalTests || 0;
        const successRate = report.summary?.successRate || report.successRate || null;
        const reportData = report;

        const upsertSql = `
          INSERT INTO testing_reports (report_id, timestamp, test_type, instructions, bugs_found, total_tests, success_rate, report_data)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          ON CONFLICT (report_id) DO UPDATE SET
            timestamp = EXCLUDED.timestamp,
            test_type = EXCLUDED.test_type,
            instructions = EXCLUDED.instructions,
            bugs_found = EXCLUDED.bugs_found,
            total_tests = EXCLUDED.total_tests,
            success_rate = EXCLUDED.success_rate,
            report_data = EXCLUDED.report_data
        `;

        await client.query(upsertSql, [reportId, timestamp, testType, instructions, bugsFound, totalTests, successRate, reportData]);
        console.log('Upserted report:', reportId, 'bugs:', bugsFound);
      } catch (err) {
        console.error('Failed to process', file, err.message || err);
      }
    }

    await client.end();
    console.log('Sync complete');
  } catch (err) {
    console.error('Sync failed:', err);
    try { await client.end(); } catch (e) {}
    process.exit(1);
  }
}

main();
