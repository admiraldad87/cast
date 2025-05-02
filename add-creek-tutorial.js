import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fetch from 'node-fetch';:
:
const __dirname = dirname(fileURLToPath(import.meta.url));
:
async function createTutorial() {
  try {
    // Read the tutorial data
    const tutorialData = JSON.parse(readFileSync(join(__dirname, 'creek-tutorial-data.json'), 'utf8'));
    
    console.log('Creating tutorial...');
    
    // Get token for auth
    const tokenResponse = await fetch('http://localhost:5001/api/auth/admin-login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin'
      }),
    });
    
    if (!tokenResponse.ok) {
      throw new Error(`Failed to get authentication token: ${tokenResponse.statusText}`);
    }
    
    const tokenData = await tokenResponse.json();
    const token = tokenData.token;
    
    // Create the tutorial
    const tutorialResponse = await fetch('http://localhost:5001/api/tutorials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(tutorialData.tutorial),
    });
    
    if (!tutorialResponse.ok) {
      const error = await tutorialResponse.text();
      throw new Error(`Failed to create tutorial: ${error}`);
    }
    
    const tutorial = await tutorialResponse.json();
    console.log(`Tutorial created with ID: ${tutorial.id}`);
    
    // Add steps to the tutorial
    for (const step of tutorialData.steps) {
      console.log(`Adding step: ${step.title}`);
      
      const stepResponse = await fetch(`http://localhost:5001/api/tutorials/${tutorial.id}/steps`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(step),
      });
      
      if (!stepResponse.ok) {
        const error = await stepResponse.text();
        throw new Error(`Failed to add step: ${error}`);
      }
    }
    
    console.log('Tutorial and steps created successfully!');
  } catch (error) {
    console.error('Error creating tutorial:', error);
  }
}

createTutorial();