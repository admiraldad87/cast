#!/bin/bash

# Enhanced Build Script with Increased JavaScript Heap Memory
# This is a direct clone of npm run build but with memory enhancements

echo "🚀 Starting memory-enhanced build process..."
echo "📊 Setting heap size to 8GB..."

# Set Node.js options for increased heap memory
export NODE_OPTIONS="--max-old-space-size=8192"
export NODE_ENV=production

echo "🔧 Node options: $NODE_OPTIONS"
echo "🌐 Environment: $NODE_ENV"

echo ""
echo "📱 Building React client with enhanced memory..."
./node_modules/.bin/vite build --outDir dist/client

if [ $? -ne 0 ]; then
    echo "❌ Client build failed!"
    exit 1
fi

echo ""
echo "🖥️  Building server with enhanced memory..."
./node_modules/.bin/esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist

if [ $? -ne 0 ]; then
    echo "❌ Server build failed!"
    exit 1
fi

echo ""
echo "✅ Memory-enhanced build completed successfully!"
echo "📁 Output directory: dist/"
echo "💾 Heap size used: 8GB"
echo ""
echo "🚀 Quick test: cd dist && node index.js"