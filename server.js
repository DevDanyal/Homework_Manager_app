#!/usr/bin/env node

// Simple static server for the Homework Manager app
const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const port = process.argv[2] || 3000;
const publicDir = '.';

const mimeTypes = {
  'html': 'text/html',
  'css': 'text/css',
  'js': 'text/javascript',
  'json': 'application/json',
  'png': 'image/png',
  'jpg': 'image/jpeg',
  'gif': 'image/gif',
  'svg': 'image/svg+xml',
  'ico': 'image/x-icon',
  'txt': 'text/plain'
};

const server = http.createServer((req, res) => {
  console.log(`Request: ${req.method} ${req.url}`);

  let filePath = req.url;
  if (filePath === '/') {
    filePath = '/index.html';
  }

  filePath = path.join(publicDir, filePath);
  const extname = path.extname(filePath).slice(1);
  const contentType = mimeTypes[extname] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        console.error(`404: File not found - ${filePath}`);
        res.writeHead(404);
        res.end('404 Not Found');
      } else {
        console.error(`Server Error: ${err.code} - ${filePath}`);
        res.writeHead(500);
        res.end('500 Server Error');
      }
    } else {
      // Add cache control headers to prevent caching
      res.writeHead(200, { 
        'Content-Type': contentType,
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(port, () => {
  const url = `http://localhost:${port}`;
  console.log(`Homework Manager server running at ${url}`);
  console.log('Press Ctrl+C to stop the server');
  
  // Open Chrome automatically
  const startChrome = (platform) => {
    const commands = {
      win32: `start "" "chrome" "${url}"`,
      darwin: `open -a "Google Chrome" ${url}`,
      linux: `google-chrome ${url}`
    };
    exec(commands[platform] || commands.win32);
  };
  
  startChrome(process.platform);
});