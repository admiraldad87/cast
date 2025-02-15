import { Router } from 'express';
import { spawn } from 'child_process';
import { join } from 'path';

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
    // Run the create-page script
    const scriptProcess = spawn('tsx', ['scripts/create-page.ts', pageName], {
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let output = '';
    let error = '';

    scriptProcess.stdout.on('data', (data) => {
      output += data.toString();
    });

    scriptProcess.stderr.on('data', (data) => {
      error += data.toString();
    });

    await new Promise((resolve, reject) => {
      scriptProcess.on('close', (code) => {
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
    return res.status(500).json({ 
      error: 'Failed to create page',
      details: error.message 
    });
  }
});

export default router;
