#!/bin/bash

# Full Deployment Script for OurCasts Platform (June 7th Configuration)
# Usage: ./deploy.sh or bash deploy.sh

echo "🚀 Starting Full Deployment Process"
echo "📅 Using June 7th configuration"

# Step 1: Install dependencies
echo "📦 Step 1: Installing dependencies..."
npm install

# Step 2: Run deployment preparation
echo "🔨 Step 2: Running deployment preparation..."
if [ -f "prepare-deployment.js" ]; then
    node prepare-deployment.js
else
    echo "⚠️ prepare-deployment.js not found, running standard build..."
    npm run build
fi

# Step 3: Check if dist directory was created
if [ ! -d "dist" ]; then
    echo "❌ Deployment preparation failed - dist directory not found"
    exit 1
fi

echo "✅ Deployment preparation completed successfully"

# Step 4: Set environment variables
echo "🌍 Step 4: Setting production environment..."
export NODE_ENV=production
export PORT=${PORT:-5001}

# Step 5: Start production server
echo "🚀 Step 5: Starting production server on port $PORT..."
echo "📍 Server will be accessible at http://localhost:$PORT"

cd dist
npm start