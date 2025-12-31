import { db } from '../db/index.js';
import * as schema from '../shared/schema.js';

async function main() {
  console.log('Schema exports includes testingReports?', Object.keys(schema).includes('testingReports'));
  console.log('DB keys:', Object.keys(db));
  try {
    const table = schema.testingReports;
    if (!table) {
      throw new Error('db.testingReports is undefined');
    }
    console.log('Table keys', Object.keys(table));
    console.log('timestamp column:', table.timestamp);
    const reportsResult = await db.select().from(table).orderBy(table.timestamp?.desc ? table.timestamp.desc() : table.timestamp);
    console.log('Rows fetched:', reportsResult.length);
    for (const row of reportsResult) {
      const reportData = row.reportData || {};
      const bugs = Array.isArray(reportData.bugs) ? reportData.bugs : [];
      console.log('Report', row.reportId, 'bugs count', bugs.length);
    }
  } catch (error) {
    console.error('Error while querying testing reports:', error);
  }
}

main();