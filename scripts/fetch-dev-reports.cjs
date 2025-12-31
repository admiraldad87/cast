#!/usr/bin/env node
const pg = require('pg');
const fs = require('fs');

async function main() {
  const connectionString = process.env.DATABASE_URL || null;
  const clientConfig = connectionString
    ? { connectionString }
    : {
        host: process.env.PGHOST || '127.0.0.1',
        port: parseInt(process.env.PGPORT || '5432', 10),
        database: process.env.PGDATABASE || 'ourcasts',
        user: process.env.PGUSER || 'ourcasts',
        password: process.env.PGPASSWORD || 'QWasZX123!'
      };

  const client = new pg.Client(clientConfig);
  try {
    await client.connect();
    const res = await client.query('SELECT report_id, timestamp, test_type, bugs_found, total_tests, success_rate, report_data FROM testing_reports ORDER BY timestamp DESC');

    const reports = [];
    let totalBugs = 0, openBugs = 0, patchedBugs = 0;
    const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 };

    for (const row of res.rows) {
      const reportData = row.report_data || {};
      const bugs = reportData.bugs || [];
      totalBugs += bugs.length;
      for (const b of bugs) {
        if (b.status === 'open') openBugs++;
        else if (b.status === 'patched' || b.status === 'fixed') patchedBugs++;
        if (b.severity && severityCounts[b.severity] !== undefined) severityCounts[b.severity]++;
      }

      reports.push({
        id: row.report_id,
        filename: `${row.report_id}.json`,
        timestamp: row.timestamp ? row.timestamp.toISOString() : reportData.timestamp,
        testType: row.test_type,
        bugsFound: row.bugs_found,
        totalTests: row.total_tests,
        successRate: row.success_rate,
        bugs: bugs,
        summary: reportData.bugSummary || {}
      });
    }

    const averageBugsPerReport = reports.length > 0 ? Math.round((totalBugs / reports.length) * 10) / 10 : 0;

    const out = {
      overview: {
        totalReports: res.rowCount,
        totalBugs,
        openBugs,
        patchedBugs,
        severityCounts,
        averageBugsPerReport
      },
      recentReports: reports
    };

    fs.writeFileSync('C:\\Windows\\Temp\\admin_reports.json', JSON.stringify(out, null, 2));
    console.log('Wrote C:\\Windows\\Temp\\admin_reports.json');
    console.log(JSON.stringify(out.overview));

    await client.end();
  } catch (err) {
    console.error('Error:', err);
    try { await client.end(); } catch(e){}
    process.exit(1);
  }
}

main();
