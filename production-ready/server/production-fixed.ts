
// Production server configuration with proper module handling
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { registerRoutes } from './routes';
import { setupJwtAuth } from './jwt-auth';
import cookieParser from 'cookie-parser';
import cors from 'cors';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function startProductionServer() {
  console.log('🚀 Starting production server...');
  
  const app = express();
  
  // Use port 5001 for deployment (configured for Replit)
  const PORT = process.env.PORT || 5001;
  
  // Enable CORS for production
  app.use(cors({
    origin: process.env.FRONTEND_URL || true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
  }));

  // Add security headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));
  app.use(cookieParser());

  // Setup JWT authentication
  setupJwtAuth(app);

  // Serve static files from client directory
  const clientPath = path.join(__dirname, 'client');
  app.use(express.static(clientPath));

  // Register API routes
  await registerRoutes(app);

  // Serve uploaded files
  app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

  // Handle client-side routing - serve index.html for non-API routes
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'API endpoint not found' });
    }
    res.sendFile(path.join(clientPath, 'index.html'));
  });

  // Global error handler
  app.use((err, req, res, next) => {
    console.error('Production server error:', err);
    res.status(500).json({ 
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
  });

  // Start server
  return new Promise((resolve, reject) => {
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`✅ Production server running on port ${PORT}`);
      console.log(`🌐 Server URL: http://0.0.0.0:${PORT}`);
      resolve(server);
    });

    server.on('error', (error) => {
      console.error('❌ Failed to start production server:', error);
      reject(error);
    });
  });
}
