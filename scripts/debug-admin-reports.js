const { db } = require('../db/index.js');

async function main() {
  try {
    const reportsResult = await db.select().from(db.testingReports).orderBy(db.testingReports.timestamp.desc());
    console.log('Rows fetched:', reportsResult.length);

    for (const row of reportsResult) {
      const reportData = row.reportData || {};
      const bugs = Array.isArray(reportData.bugs) ? reportData.bugs : [];
      console.log('Report', row.reportId, 'bugs count', bugs.length);
    }

    console.log('Done');
  } catch (error) {
    console.error('Error while querying testing reports:', error);
  } finally {
    process.exit(0);
  }
}

main();