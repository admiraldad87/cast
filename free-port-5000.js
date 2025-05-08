import { execSync } from 'child_process';

// This script will attempt to free up port 5000 by finding and killing processes using it
console.log('Attempting to free up port 5000...');

try {
  // Find processes using port 5000
  console.log('Finding processes using port 5000...');
  
  // On Linux (including Replit's environment)
  const findCommand = "lsof -i :5000 -t";
  
  try {
    const pids = execSync(findCommand).toString().trim().split('\n');
    
    if (pids.length > 0 && pids[0] !== '') {
      console.log(`Found ${pids.length} process(es) using port 5000`);
      
      // Kill each process
      pids.forEach(pid => {
        if (pid) {
          console.log(`Killing process ${pid}...`);
          try {
            execSync(`kill -9 ${pid}`);
            console.log(`Successfully killed process ${pid}`);
          } catch (killError) {
            console.error(`Failed to kill process ${pid}:`, killError.message);
          }
        }
      });
      
      console.log('All processes have been handled');
    } else {
      console.log('No processes found using port 5000');
    }
  } catch (findError) {
    if (findError.status === 1) {
      console.log('No processes found using port 5000');
    } else {
      throw findError;
    }
  }
  
  console.log('Port 5000 should now be available');
} catch (error) {
  console.error('An error occurred:', error.message);
  process.exit(1);
}