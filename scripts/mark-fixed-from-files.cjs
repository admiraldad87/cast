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
        const reportId = report.id || file.replace(/\.json$/i, '');
        if (!report.bugs || !Array.isArray(report.bugs)) continue;

        let changed = false;
        for (const bug of report.bugs) {
          if (bug.status === 'fixed') {
            // Fetch DB report
            const sel = await client.query('SELECT report_data FROM testing_reports WHERE report_id = $1 LIMIT 1', [reportId]);
            if (sel.rowCount === 0) {
              // upsert whole report
              await client.query('INSERT INTO testing_reports (report_id, timestamp, test_type, instructions, bugs_found, total_tests, success_rate, report_data) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [reportId, report.timestamp || new Date(), report.testType || null, null, report.bugs.length, report.totalTests || 0, report.summary?.successRate || null, report]);
              console.log('Inserted missing report into DB:', reportId);
            } else {
              const dbReport = sel.rows[0].report_data || {};
              const dbBug = (dbReport.bugs || []).find(b => b.id === bug.id);
              if (!dbBug || dbBug.status !== 'fixed') {
                // update dbReport bug entry or append
                if (!dbReport.bugs) dbReport.bugs = report.bugs;
                else {
                  const idx = dbReport.bugs.findIndex(b => b.id === bug.id);
                  if (idx === -1) dbReport.bugs.push(bug);
                  else dbReport.bugs[idx] = { ...dbReport.bugs[idx], ...bug };
                }
                await client.query('UPDATE testing_reports SET report_data = $1, bugs_found = $2 WHERE report_id = $3', [dbReport, dbReport.bugs.length, reportId]);
                console.log('Updated DB report with fixed bug:', reportId, bug.id);
                changed = true;
              }
            }
          }
        }
        if (!changed) {
          // nothing to do
        }
      } catch (err) {
        console.error('Failed to process file', file, err.message || err);
      }
    }
    await client.end();
    console.log('Completed marking fixed bugs from files');
  } catch (err) {
    console.error('Error in script', err);
    try { await client.end(); } catch(e){}
    process.exit(1);
  }
}

main();
