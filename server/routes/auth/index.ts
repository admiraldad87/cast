import express from 'express';
import firebaseAuthRouter from './firebase-auth';

const router = express.Router();

// Register the Firebase authentication routes
router.use('/firebase', firebaseAuthRouter);

// Add a status endpoint to check if Firebase auth is configured
router.get('/firebase/status', (req, res) => {
  const isConfigured = process.env.VITE_FIREBASE_API_KEY && 
                       process.env.VITE_FIREBASE_PROJECT_ID && 
                       process.env.VITE_FIREBASE_APP_ID;
  
  res.json({
    configured: !!isConfigured,
    enabled: !!isConfigured
  });
});

export default router;