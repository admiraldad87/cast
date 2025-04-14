const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

async function createTutorial() {
  try {
    // Read the tutorial data
    const tutorialData = JSON.parse(fs.readFileSync(path.join(__dirname, 'creek-tutorial-data.json'), 'utf8'));
    
    console.log('Creating tutorial...');
    
    // Create the tutorial
    const tutorialResponse = await fetch('http://localhost:3001/api/tutorials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(tutorialData.tutorial),
    });
    
    if (!tutorialResponse.ok) {
      throw new Error(`Failed to create tutorial: ${tutorialResponse.statusText}`);
    }
    
    const tutorial = await tutorialResponse.json();
    console.log(`Tutorial created with ID: ${tutorial.id}`);
    
    // Add steps to the tutorial
    for (const step of tutorialData.steps) {
      console.log(`Adding step: ${step.title}`);
      
      const stepResponse = await fetch(`http://localhost:3001/api/tutorials/${tutorial.id}/steps`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(step),
      });
      
      if (!stepResponse.ok) {
        throw new Error(`Failed to add step: ${stepResponse.statusText}`);
      }
    }
    
    console.log('Tutorial and steps created successfully!');
  } catch (error) {
    console.error('Error creating tutorial:', error);
  }
}

createTutorial();