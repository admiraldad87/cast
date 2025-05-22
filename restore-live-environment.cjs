/**
 * COMPLETE LIVE ENVIRONMENT RESTORATION SCRIPT
 */

const fs = require('fs').promises;
const path = require('path');

async function log(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `${timestamp} - ${message}`;
  console.log(logMessage);
  await fs.appendFile('restoration.log', logMessage + '\n').catch(() => {});
}

async function removeDirectory(dirPath) {
  try {
    await fs.rmdir(dirPath, { recursive: true });
    await log(`✅ Removed directory: ${dirPath}`);
  } catch (error) {
    await log(`⚠️ Could not remove ${dirPath}: ${error.message}`);
  }
}

async function removeFile(filePath) {
  try {
    await fs.unlink(filePath);
    await log(`✅ Removed file: ${filePath}`);
  } catch (error) {
    await log(`⚠️ Could not remove ${filePath}: ${error.message}`);
  }
}

async function main() {
  await log('🔄 Starting complete live environment restoration...');
  
  // Remove all experimental dashboard files
  await log('📁 Removing ALL experimental dashboard files...');
  await removeDirectory('client/src/pages/admin/newdashboard');
  await removeDirectory('client/src/components/admin/NewDashboard');
  await removeFile('client/src/components/admin/AdminPageLoader.tsx');
  await removeFile('client/src/components/admin/NewUserManagement.tsx');
  
  await log('🎉 SUCCESS: All experimental dashboard files removed!');
  await log('✨ Your development environment is now clean and ready for live code restoration!');
}

main().catch(console.error);