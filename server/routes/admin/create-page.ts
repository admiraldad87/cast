import { Router } from 'express';
import { spawn } from 'child_process';
import { join } from 'path';
import path from 'path';

const router = Router();

router.post('/api/admin/create-page', async (req, res) => {
  if (!req.user?.isAdmin) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { pageName } = req.body;

  if (!pageName) {
    return res.status(400).json({ error: 'Page name is required' });
  }

  try {
    // Get the absolute path to the create-page.ts script
    const scriptPath = path.resolve(process.cwd(), 'scripts/create-page.ts');
    console.log('Executing script at:', scriptPath);

    // Run the create-page script with proper path
    const scriptProcess = spawn('tsx', [scriptPath, pageName], {
      stdio: 'pipe',
      cwd: process.cwd()
    });

    let output = '';
    let error = '';

    scriptProcess.stdout.on('data', (data) => {
      output += data.toString();
      console.log('Script output:', data.toString());
    });

    scriptProcess.stderr.on('data', (data) => {
      error += data.toString();
      console.error('Script error:', data.toString());
    });

    await new Promise((resolve, reject) => {
      scriptProcess.on('close', (code) => {
        console.log('Script exited with code:', code);
        if (code === 0) {
          resolve(output);
        } else {
          reject(new Error(error || 'Failed to create page'));
        }
      });
    });

    return res.json({ 
      success: true, 
      message: `Page "${pageName}" created successfully`,
      output 
    });
  } catch (error: any) {
    console.error('Error creating page:', error);
    console.error('Script path attempted:', scriptPath);
    return res.status(500).json({ 
      error: 'Failed to create page',
      details: error.message,
      scriptPath
    });
  }
});

export default router;