#!/usr/bin/env node
/**
 * Comprehensive Security Audit for OurCasts Platform
 * Checks for common vulnerabilities and security misconfigurations
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const findings = [];
const critical = [];
const warnings = [];

function addFinding(severity, category, file, line, issue, recommendation) {
  const finding = { severity, category, file, line, issue, recommendation };
  findings.push(finding);
  
  if (severity === 'CRITICAL') {
    critical.push(finding);
  } else if (severity === 'WARNING') {
    warnings.push(finding);
  }
}

// Check for SQL injection vulnerabilities
function checkSQLInjection() {
  console.log('🔍 Checking for SQL injection vulnerabilities...');
  
  const routeFiles = fs.readdirSync('server/routes', { recursive: true })
    .filter(file => file.endsWith('.ts'))
    .map(file => path.join('server/routes', file));

  routeFiles.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for unsafe parameter usage
      if (line.includes('req.params') && !line.includes('parseInt') && !line.includes('Number(')) {
        if (line.includes('sql`') || line.includes('query(')) {
          addFinding('CRITICAL', 'SQL_INJECTION', file, index + 1, 
            'Unsanitized req.params used in SQL query', 
            'Use parseInt() or validate parameters before SQL operations');
        }
      }
      
      // Check for string concatenation in SQL
      if (line.includes('sql`') && (line.includes('${req.') || line.includes('+ req.'))) {
        addFinding('CRITICAL', 'SQL_INJECTION', file, index + 1,
          'Direct parameter interpolation in SQL', 
          'Use parameterized queries with proper escaping');
      }
    });
  });
}

// Check authentication and authorization
function checkAuthentication() {
  console.log('🔍 Checking authentication and authorization...');
  
  const routeFiles = fs.readdirSync('server/routes', { recursive: true })
    .filter(file => file.endsWith('.ts'))
    .map(file => path.join('server/routes', file));

  routeFiles.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for unprotected admin routes
      if (line.includes('router.') && line.includes('/admin/') && 
          !content.includes('requireAdmin') && !content.includes('checkPermission')) {
        addFinding('CRITICAL', 'AUTHORIZATION', file, index + 1,
          'Admin route without authentication check',
          'Add requireAdmin middleware or checkPermission');
      }
      
      // Check for missing authentication on sensitive operations
      if ((line.includes('DELETE') || line.includes('PUT') || line.includes('PATCH')) &&
          !content.includes('req.user') && !content.includes('isAuthenticated')) {
        addFinding('WARNING', 'AUTHORIZATION', file, index + 1,
          'Destructive operation without user authentication',
          'Add authentication middleware');
      }
    });
  });
}

// Check for file upload vulnerabilities
function checkFileUpload() {
  console.log('🔍 Checking file upload security...');
  
  const files = ['server/routes.ts', 'server/index.ts'];
  
  files.forEach(file => {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split('\n');
      
      lines.forEach((line, index) => {
        if (line.includes('multer') && !content.includes('fileFilter')) {
          addFinding('WARNING', 'FILE_UPLOAD', file, index + 1,
            'File upload without type validation',
            'Add fileFilter to restrict file types');
        }
        
        if (line.includes('upload') && !content.includes('limits')) {
          addFinding('WARNING', 'FILE_UPLOAD', file, index + 1,
            'File upload without size limits',
            'Add file size limits to prevent DoS');
        }
      });
    }
  });
}

// Check environment variable exposure
function checkEnvironmentSecurity() {
  console.log('🔍 Checking environment variable security...');
  
  if (fs.existsSync('.env')) {
    const envContent = fs.readFileSync('.env', 'utf8');
    const lines = envContent.split('\n');
    
    lines.forEach((line, index) => {
      if (line.includes('SECRET') && line.includes('=') && 
          (line.includes('test') || line.includes('123') || line.includes('password'))) {
        addFinding('CRITICAL', 'SECRETS', '.env', index + 1,
          'Weak or test secrets in environment file',
          'Use strong, unique secrets in production');
      }
    });
  }
}

// Check CORS configuration
function checkCORS() {
  console.log('🔍 Checking CORS configuration...');
  
  const serverFile = 'server/index.ts';
  if (fs.existsSync(serverFile)) {
    const content = fs.readFileSync(serverFile, 'utf8');
    
    if (content.includes('cors()') && !content.includes('origin:')) {
      addFinding('WARNING', 'CORS', serverFile, 0,
        'CORS configured without origin restrictions',
        'Specify allowed origins for production');
    }
  }
}

// Check rate limiting
function checkRateLimiting() {
  console.log('🔍 Checking rate limiting...');
  
  const serverFile = 'server/index.ts';
  if (fs.existsSync(serverFile)) {
    const content = fs.readFileSync(serverFile, 'utf8');
    
    if (!content.includes('rateLimit') && !content.includes('rate-limit')) {
      addFinding('WARNING', 'RATE_LIMITING', serverFile, 0,
        'No rate limiting configured',
        'Add express-rate-limit for API endpoints');
    }
  }
}

// Check input validation
function checkInputValidation() {
  console.log('🔍 Checking input validation...');
  
  const routeFiles = fs.readdirSync('server/routes', { recursive: true })
    .filter(file => file.endsWith('.ts'))
    .map(file => path.join('server/routes', file));

  routeFiles.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (line.includes('req.body') && !content.includes('zod') && 
          !content.includes('validate') && !content.includes('schema')) {
        addFinding('WARNING', 'INPUT_VALIDATION', file, index + 1,
          'Request body used without validation',
          'Add Zod schema validation for request bodies');
      }
    });
  });
}

// Fix creek URL structure
function fixCreekURLStructure() {
  console.log('🔧 Fixing creek URL structure...');
  
  // Check if the creek detail route exists
  const appFile = 'client/src/App.tsx';
  const content = fs.readFileSync(appFile, 'utf8');
  
  if (!content.includes('/creek/:state/:name')) {
    addFinding('CRITICAL', 'ROUTING', appFile, 0,
      'Missing creek detail route causing 404s',
      'Add Route path="/creek/:state/:name" to handle creek URLs');
  }
}

// Main audit function
async function runSecurityAudit() {
  console.log('🛡️  Starting Comprehensive Security Audit\n');
  
  checkSQLInjection();
  checkAuthentication();
  checkFileUpload();
  checkEnvironmentSecurity();
  checkCORS();
  checkRateLimiting();
  checkInputValidation();
  fixCreekURLStructure();
  
  console.log('\n📊 Security Audit Results');
  console.log('========================');
  console.log(`Critical Issues: ${critical.length}`);
  console.log(`Warnings: ${warnings.length}`);
  console.log(`Total Findings: ${findings.length}\n`);
  
  if (critical.length > 0) {
    console.log('🚨 CRITICAL ISSUES:');
    critical.forEach((finding, index) => {
      console.log(`${index + 1}. ${finding.category} in ${finding.file}:${finding.line}`);
      console.log(`   Issue: ${finding.issue}`);
      console.log(`   Fix: ${finding.recommendation}\n`);
    });
  }
  
  if (warnings.length > 0) {
    console.log('⚠️  WARNINGS:');
    warnings.forEach((finding, index) => {
      console.log(`${index + 1}. ${finding.category} in ${finding.file}:${finding.line}`);
      console.log(`   Issue: ${finding.issue}`);
      console.log(`   Fix: ${finding.recommendation}\n`);
    });
  }
  
  // Save detailed report
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      critical: critical.length,
      warnings: warnings.length,
      total: findings.length
    },
    findings: findings
  };
  
  fs.writeFileSync('security-audit-report.json', JSON.stringify(report, null, 2));
  console.log('📝 Detailed report saved to security-audit-report.json');
  
  return report;
}

// Run audit if this is the main module
if (import.meta.url === `file://${process.argv[1]}`) {
  runSecurityAudit().catch(console.error);
}