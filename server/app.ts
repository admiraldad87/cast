import express from 'express';
import createPageRoute from './routes/admin/create-page';

const app = express();

// Parse JSON bodies
app.use(express.json());

// Use the create page route
app.use(createPageRoute);

export default app;