#!/usr/bin/env node
// Script to free up port 5000 before server startup

const net = require('net');
const port = 5000;
const host = '0.0.0.0';

// Check if port is in use
const checkPortInUse = () => {
  return new Promise((resolve) => {
    const server = net.createServer();
    
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`Port ${port} is already in use`);
        resolve(true);
      } else {
        console.error('Error checking port:', err);
        resolve(false);
      }
    });
    
    server.once('listening', () => {
      server.close();
      console.log(`Port ${port} is free`);
      resolve(false);
    });
    
    server.listen(port, host);
  });
};

const main = async () => {
  try {
    const portInUse = await checkPortInUse();
    if (portInUse) {
      console.log(`Attempting to free port ${port}...`);
      
      // Try to connect to the port 
      const socket = new net.Socket();
      
      socket.on('error', (err) => {
        console.log(`Failed to connect to port ${port}: ${err.message}`);
      });
      
      socket.connect(port, host, () => {
        console.log(`Connected to port ${port}`);
        socket.destroy();
      });
      
      // Wait a moment and check again
      await new Promise(r => setTimeout(r, 1000));
      const stillInUse = await checkPortInUse();
      
      if (stillInUse) {
        console.log(`Port ${port} is still in use after attempts to free it`);
        process.exit(1);
      } else {
        console.log(`Port ${port} is now free`);
        process.exit(0);
      }
    } else {
      console.log(`Port ${port} is already free`);
      process.exit(0);
    }
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

main();