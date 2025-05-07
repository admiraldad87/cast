import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { fileURLToPath } from 'url';

// Configuration
const API_URL = 'http://localhost:5000'; // Change to production URL if needed
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEMPLATE_PATH = path.join(__dirname, 'tos-template.json');

async function importTosPage() {
  try {
    // Read the template file
    const templateData = fs.readFileSync(TEMPLATE_PATH, 'utf8');
    const template = JSON.parse(templateData);
    
    console.log(`Importing Terms of Service page with slug: ${template.slug}`);
    
    // Send the page to the CMS API
    const response = await axios.post(`${API_URL}/api/cms`, template, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    if (response.status === 201 || response.status === 200) {
      console.log('✅ Terms of Service page imported successfully!');
      console.log(`Page URL: ${API_URL}/p/${template.slug}`);
      return true;
    } else {
      console.error('❌ Failed to import Terms of Service page:', response.statusText);
      return false;
    }
  } catch (error) {
    console.error('❌ Error importing Terms of Service page:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    }
    return false;
  }
}

// Execute the import
importTosPage()
  .then(success => {
    if (!success) {
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });