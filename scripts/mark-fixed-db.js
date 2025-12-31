#!/usr/bin/env node
/**
 * scripts/mark-fixed-db.js
 *
 * Usage: node scripts/mark-fixed-db.js <reportFilename> <bugId> "<fixNotes>" [username]
 * Example: node scripts/mark-fixed-db.js comprehensive-1700000000000.json bug-123 "Fixed null check" deployer
 */

const pg = require('pg');

async function main() {
  const args = process.argv.slice(2);
  if (args.length < 3) {
    console.error('Usage: node scripts/mark-fixed-db.js <reportFilename> <bugId> "<fixNotes>" [username]');
    process.exit(2);
  }

  const [reportFilename, bugId, fixNotesArg, usernameArg] = args;
  const fixedBy = usernameArg || process.env.USER || 'script';
  const fixNotes = fixNotesArg;
  const reportId = String(reportFilename).replace(/\.json$/i, '');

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

    const selectSql = 'SELECT report_data FROM testing_reports WHERE report_id = $1 LIMIT 1';
    const selectRes = await client.query(selectSql, [reportId]);

    if (selectRes.rowCount === 0) {
      console.error('Report not found in DB:', reportId);
      process.exit(1);
    }

    const reportData = selectRes.rows[0].report_data || {};
    if (!reportData.bugs || !Array.isArray(reportData.bugs)) {
      console.error('No bugs array in report_data for:', reportId);
      process.exit(1);
    }

    const bug = reportData.bugs.find(b => b.id === bugId);
    if (!bug) {
      console.error('Bug not found in report_data:', bugId);
      process.exit(1);
    }

    bug.status = 'fixed';
    bug.fixNotes = fixNotes;
    bug.fixedAt = new Date().toISOString();
    bug.fixedBy = fixedBy;

    // Recompute summary
    const total = reportData.bugs.length;
    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };
    let patched = 0, openBugs = 0;
    for (const b of reportData.bugs) {
      const sev = (b.severity || '').toLowerCase();
      if (severityCounts.hasOwnProperty(sev)) severityCounts[sev]++;
      if (b.status === 'fixed' || b.status === 'patched') patched++;
      else openBugs++;
    }
    reportData.bugSummary = reportData.bugSummary || {};
    reportData.bugSummary.total = total;
    reportData.bugSummary.critical = severityCounts.critical;
    reportData.bugSummary.high = severityCounts.high;
    reportData.bugSummary.medium = severityCounts.medium;
    reportData.bugSummary.low = severityCounts.low;

    const updateSql = 'UPDATE testing_reports SET report_data = $1, bugs_found = $2 WHERE report_id = $3';
    await client.query(updateSql, [reportData, total, reportId]);

    console.log(`Marked bug ${bugId} fixed in report ${reportId}`);
    await client.end();
    process.exit(0);
  } catch (err) {
    console.error('Error updating DB:', err);
    try { await client.end(); } catch (e) {}
    process.exit(1);
  }
}

main();
