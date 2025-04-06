#!/bin/bash

# Set up path to our portable Node.js
export PATH=$PWD/node_portable/node-v20.12.1-linux-x64/bin:$PATH

# Print Node.js and npm versions for debugging
echo "Using Node.js version: $(node -v)"
echo "Using npm version: $(npm -v)"

# Run the app using our portable Node.js
npm run dev