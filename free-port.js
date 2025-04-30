import { execSync } from 'child_process';

console.log("Attempting to free port 5000...");

try {
  // Find processes using port 5000
  console.log("Finding processes using port 5000...");
  const processListingCommand = process.platform === 'win32' 
    ? 'netstat -ano | findstr :5000'
    : 'ps aux | grep "node\\|tsx"';
  
  const processes = execSync(processListingCommand, { encoding: 'utf8' });
  console.log("Found processes:", processes);
  
  // Try to kill processes
  console.log("Attempting to kill processes...");
  if (process.platform === 'win32') {
    execSync('taskkill /F /IM node.exe');
  } else {
    execSync('pkill -9 node || true');
    execSync('pkill -9 tsx || true');
    execSync('pkill -f server/index.ts || true');
  }
  console.log("Processes killed!");
} catch (error) {
  console.error("Error while freeing port:", error.message);
}

console.log("Port 5000 should now be available.");