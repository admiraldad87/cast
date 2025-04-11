#!/bin/bash

# Run Creek Baseline Tests
# This script generates a JWT token and runs the baseline test script

# Generate a token
echo "Generating JWT token for admin user..."
TOKEN=$(node scripts/get-token.js 4 admin)

# Extract just the token value (between the lines)
AUTH_TOKEN=$(echo "$TOKEN" | grep -A1 "------" | grep -v "------" | head -1)

# Export the token as an environment variable
export AUTH_TOKEN

# Run the tests
echo "Running baseline tests..."
node scripts/test-baselines.js

echo "Tests completed."