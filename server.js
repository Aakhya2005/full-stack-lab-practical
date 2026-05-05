const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const logFile = path.join(__dirname, 'visitors.log');
const backupFile = path.join(__dirname, 'backup.log');

function formatUptime(secondsTotal) {
  const hours = Math.floor(secondsTotal / 3600);
  const minutes = Math.floor((secondsTotal % 3600) / 60);
  const seconds = Math.floor(secondsTotal % 60);
  return `${hours}h ${minutes}m ${seconds}s`;
}

function getSystemInfo() {
  const cpus = os.cpus();
  return {
    hostname: os.hostname(),
    platform: os.platform(),
    cpuModel: cpus[0] ? cpus[0].model : 'unknown',
    cpuCores: cpus.length,
    totalMemoryGB: (os.totalmem() / 1024 / 1024 / 1024).toFixed(2),
    freeMemoryGB: (os.freemem() / 1024 / 1024 / 1024).toFixed(2),
    uptime: formatUptime(os.uptime()),
  };
}

function sendResponse(res, statusCode, body, contentType) {
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'Content-Length': Buffer.byteLength(body, 'utf8'),
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const { method, url } = req;

  if (method !== 'GET') {
    return sendResponse(res, 404, 'Not Found', 'text/plain');
  }

  switch (url) {
    case '/visit': {
      const timestamp = new Date().toISOString();
      fs.appendFile(logFile, timestamp + os.EOL, err => {
        if (err) {
          return sendResponse(res, 500, 'Failed to log visit', 'text/plain');
        }
        sendResponse(res, 200, 'Visit logged', 'text/plain');
      });
      break;
    }

    case '/logs': {
      fs.readFile(logFile, 'utf8', (err, data) => {
        if (err) {
          if (err.code === 'ENOENT') {
            return sendResponse(res, 200, '', 'text/plain');
          }
          return sendResponse(res, 500, 'Failed to read logs', 'text/plain');
        }
        sendResponse(res, 200, data, 'text/plain');
      });
      break;
    }

    case '/copy-logs': {
      fs.copyFile(logFile, backupFile, err => {
        if (err) {
          if (err.code === 'ENOENT') {
            return sendResponse(res, 200, 'No log file to copy', 'text/plain');
          }
          return sendResponse(res, 500, 'Failed to copy logs', 'text/plain');
        }
        sendResponse(res, 200, 'Logs copied', 'text/plain');
      });
      break;
    }

    case '/clear-logs': {
      fs.unlink(logFile, err => {
        if (err) {
          if (err.code === 'ENOENT') {
            return sendResponse(res, 200, 'Logs cleared', 'text/plain');
          }
          return sendResponse(res, 500, 'Failed to clear logs', 'text/plain');
        }
        sendResponse(res, 200, 'Logs cleared', 'text/plain');
      });
      break;
    }

    case '/system-info': {
      const info = getSystemInfo();
      sendResponse(res, 200, JSON.stringify(info), 'application/json');
      break;
    }

    default:
      sendResponse(res, 404, 'Not Found', 'text/plain');
  }
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
