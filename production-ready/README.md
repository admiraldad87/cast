# OurCasts Production Deployment

## What's Included
This deployment contains your complete OurCasts application:

✅ **Complete React Application** - All your React components, pages, and styles
✅ **Complete Server** - All API routes, authentication, database integration
✅ **Database Schema** - Complete Drizzle ORM setup and schemas
✅ **Assets & Uploads** - All media files and static assets
✅ **Configuration** - Production-ready configs for Vite, Tailwind, etc.

## Quick Start

### 1. Upload to Production Server
Upload this entire `dist/` directory to your production server.

### 2. Install Dependencies
```bash
cd dist
npm install
```

### 3. Set Environment Variables
Create or update `.env` file with:
```
DATABASE_URL=your_postgresql_connection_string
NODE_ENV=production
PORT=5001
# Add other environment variables as needed
```

### 4. Start the Application

**Option A: Direct start**
```bash
npm start
```

**Option B: Using startup script**
```bash
./start.sh
```

**Option C: With PM2 (recommended)**
```bash
npm install -g pm2
pm2 start "npm start" --name "ourcasts"
```

## Features Included

### Frontend (React)
- Complete React application with all pages and components
- Tailwind CSS styling with your custom theme
- All hooks, utilities, and logic
- Image assets and uploads
- Client-side routing with Wouter

### Backend (Express + TypeScript)
- Complete Express server with all API routes
- Authentication system (local, Google, Facebook, TikTok)
- Database integration with Drizzle ORM
- File upload handling
- WebSocket support
- Cron jobs and background tasks
- Email services
- Payment integration (Stripe, PayPal)

### Database
- Complete PostgreSQL schema
- Drizzle ORM with all models and relationships
- Migration support
- Proper indexing and constraints

## Production Features
- Proper error handling and logging
- Security middleware and CORS
- Session management
- Rate limiting
- File serving optimization
- Health check endpoints

## Monitoring
The application includes health check endpoints:
- `GET /api/health` - Basic health check
- `GET /api/test` - API functionality test

## Logs
Application logs will show:
- Server startup information
- Database connection status
- API request/response logging
- Error tracking

Your complete OurCasts application is ready for production deployment!
