#!/bin/bash
export PATH=$PWD/node_portable/node-v20.12.1-linux-x64/bin:$PATH
node -v
npm -v
echo "Path is now set up. You can now run npm commands."
exec "$@"
