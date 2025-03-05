
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';

// Directories to scan for files
const dirs = [
  'client',
  'server',
  'db',
  'scripts',
  'shared'
];

// File extensions to check
const extensions = ['.ts', '.tsx', '.js', '.jsx', '.json', '.css', '.scss'];

// Files to ignore (config files, etc.)
const ignoreFiles = [
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'tailwind.config.ts',
  'postcss.config.js',
  'vite.config.ts',
  'drizzle.config.ts',
  '.gitignore',
  '.env',
  'theme.json'
];

// Directories to ignore
const ignoreDirs = [
  'node_modules',
  'dist',
  'migrations',
  'uploads'
];

// Get all files with specific extensions
function getAllFiles(dirPath: string, arrayOfFiles: string[] = []): string[] {
  if (ignoreDirs.some(dir => dirPath.includes(dir))) {
    return arrayOfFiles;
  }

  const files = fs.readdirSync(dirPath);

  files.forEach(file => {
    const filePath = path.join(dirPath, file);
    
    if (fs.statSync(filePath).isDirectory()) {
      arrayOfFiles = getAllFiles(filePath, arrayOfFiles);
    } else {
      const ext = path.extname(file);
      if (extensions.includes(ext) && !ignoreFiles.includes(file)) {
        arrayOfFiles.push(filePath);
      }
    }
  });

  return arrayOfFiles;
}

// Check if a file is imported or required anywhere
function isFileReferenced(filePath: string): boolean {
  const fileName = path.basename(filePath);
  const fileNameWithoutExt = fileName.split('.')[0];
  
  try {
    // Search for imports of this file across the codebase
    const result = execSync(`grep -r --include="*.{ts,tsx,js,jsx}" "${fileNameWithoutExt}" .`, { stdio: 'pipe' }).toString();
    
    // Count occurrences, excluding the file itself and comments
    const occurrences = result.split('\n')
      .filter(line => 
        line && 
        !line.includes(`/${fileName}:`) && 
        !line.includes('//') && 
        !line.includes('* ')
      );
    
    return occurrences.length > 0;
  } catch (error) {
    // grep exits with non-zero if nothing found
    return false;
  }
}

// Main function
function findUnusedFiles() {
  let allFiles: string[] = [];
  
  // Collect all files from specified directories
  dirs.forEach(dir => {
    if (fs.existsSync(dir)) {
      allFiles = getAllFiles(dir, allFiles);
    }
  });
  
  console.log(`Found ${allFiles.length} files to check.`);
  
  // Check each file for references
  const unusedFiles = allFiles.filter(file => !isFileReferenced(file));
  
  console.log('\nPotentially unused files:');
  unusedFiles.forEach(file => {
    console.log(file);
  });
  
  console.log(`\nFound ${unusedFiles.length} potentially unused files.`);
}

// Run the function
findUnusedFiles();
