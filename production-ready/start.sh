#!/bin/bash
# OurCasts Production Startup Script

echo "🚀 Starting OurCasts in production mode..."

# Set environment variables
export NODE_ENV=production
export PORT=${PORT:-5001}

echo "🔧 Environment: $NODE_ENV"
echo "🌐 Port: $PORT"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  npm install
fi

# Start the application
echo "▶️ Starting OurCasts server..."
npm start
