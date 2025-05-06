#!/bin/bash

# Start the proxy in the background
echo "🔄 Starting port proxy (5000 -> 5001)..."
node replit-proxy-5001.cjs &
PROXY_PID=$!

# Start the server 
echo "🚀 Starting main application server..."
npm run dev

# If the main server exits, also kill the proxy
kill $PROXY_PID