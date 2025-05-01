import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 5006;

// Create a directory to store copied images
const publicImagesDir = path.join(__dirname, 'public', 'images');
if (!fs.existsSync(publicImagesDir)) {
  fs.mkdirSync(publicImagesDir, { recursive: true });
}

// Copy files from attached_assets to public/images
const attachedAssetsDir = path.join(__dirname, 'attached_assets');
if (fs.existsSync(attachedAssetsDir)) {
  console.log('Copying files from attached_assets to public/images...');
  
  try {
    const files = fs.readdirSync(attachedAssetsDir);
    files.forEach(file => {
      const sourcePath = path.join(attachedAssetsDir, file);
      const destPath = path.join(publicImagesDir, file);
      
      // Only copy if it's a file (not a directory)
      if (fs.statSync(sourcePath).isFile()) {
        fs.copyFileSync(sourcePath, destPath);
        console.log(`Copied: ${file}`);
      }
    });
    console.log('All files copied successfully!');
  } catch (err) {
    console.error('Error copying files:', err);
  }
}

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Special route to serve attached_assets directly
app.use('/attached_assets', express.static(path.join(__dirname, 'attached_assets')));

// Special route to serve images from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Test route
app.get('/test', (req, res) => {
  res.send('Image server is running!');
});

// Start the server
app.listen(PORT, () => {
  console.log(`Image server running on http://localhost:${PORT}`);
  console.log(`Access images at http://localhost:${PORT}/images/[filename]`);
  console.log(`Or original files at http://localhost:${PORT}/attached_assets/[filename]`);
});