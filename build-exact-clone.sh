#!/bin/bash

# Exact Clone of npm run build with Enhanced Memory
# This is EXACTLY what npm run build does but with 8GB heap memory

echo "🚀 Starting exact clone of npm run build with enhanced memory..."

# Set enhanced memory allocation
export NODE_OPTIONS="--max-old-space-size=8192"
export NODE_ENV=production

echo "📊 Enhanced memory: 8GB heap size"
echo "🔧 Running: vite build && esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist"

# Run the EXACT same command as npm run build
NODE_OPTIONS="--max-old-space-size=8192" ./node_modules/.bin/vite build && NODE_OPTIONS="--max-old-space-size=8192" ./node_modules/.bin/esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist

if [ $? -eq 0 ]; then
    echo "✅ Build completed successfully!"
    echo "📁 Checking output structure..."
    
    # Verify the expected files exist
    if [ -f "dist/public/index.html" ]; then
        echo "✅ dist/public/index.html exists"
    else
        echo "❌ dist/public/index.html missing"
    fi
    
    if [ -f "dist/index.js" ]; then
        echo "✅ dist/index.js exists"
    else
        echo "❌ dist/index.js missing"
    fi
    
    echo "🎉 Enhanced memory build completed!"
else
    echo "❌ Build failed!"
    exit 1
fi