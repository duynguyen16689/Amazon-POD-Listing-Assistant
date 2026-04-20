// ========================================
// Simple Node.js Server with GPT API Proxy
// Serves static files + proxies GPT API requests to avoid CORS
// ========================================

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3030;

// MIME types for static files
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.gif':  'image/gif',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.ttf':  'font/ttf',
  '.md':   'text/markdown',
  '.csv':  'text/csv',
};

const server = http.createServer((req, res) => {

  // ─── Config API: GET ──────────────────────────────────────────────
  if (req.url === '/api/config' && req.method === 'GET') {
    handleConfigGet(req, res);
    return;
  }

  // ─── Config API: POST (save) ──────────────────────────────────────
  if (req.url === '/api/config' && req.method === 'POST') {
    handleConfigPost(req, res);
    return;
  }

  // ─── Login API: POST ──────────────────────────────────────────────
  if (req.url === '/api/login' && req.method === 'POST') {
    handleLogin(req, res);
    return;
  }

  // ─── Trademark CSV Proxy ──────────────────────────────────────────
  if (req.url.startsWith('/api/trademark-csv') && req.method === 'GET') {
    handleTrademarkCsvProxy(req, res);
    return;
  }

  // ─── GPT API Proxy ────────────────────────────────────────────────
  if (req.url === '/api/gpt' && req.method === 'POST') {
    handleGptProxy(req, res);
    return;
  }

  // ─── CORS preflight ───────────────────────────────────────────────
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    res.end();
    return;
  }

  // ─── Static file serving ──────────────────────────────────────────
  const parsedUrl = url.parse(req.url);
  let pathname = decodeURIComponent(parsedUrl.pathname);
  if (pathname === '/') pathname = '/index.html';

  const filePath = path.join(__dirname, pathname);

  // Security: prevent directory traversal
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404);
        res.end('Not Found');
      } else {
        res.writeHead(500);
        res.end('Internal Server Error');
      }
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

// ─── Trademark CSV Proxy Handler ───────────────────────────────────────
function handleTrademarkCsvProxy(req, res) {
  const parsedReq = url.parse(req.url, true);
  const targetUrl = parsedReq.query.url ||
    'https://docs.google.com/spreadsheets/d/1Zj7lWnWJWhgYvD-e2isuM7VQ4mQLgDByRCsYFz8kY5Y/export?format=csv&gid=0';

  const HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; PODBot/1.0)' };

  function fetchUrl(targetUrlStr, redirectsLeft) {
    let parsedTarget;
    try { parsedTarget = new URL(targetUrlStr); } catch (e) {
      return sendError(res, 400, `Invalid trademark URL: ${e.message}`);
    }

    const protocol = parsedTarget.protocol === 'https:' ? https : http;
    const options = {
      hostname: parsedTarget.hostname,
      port: parsedTarget.port || (parsedTarget.protocol === 'https:' ? 443 : 80),
      path: parsedTarget.pathname + (parsedTarget.search || ''),
      method: 'GET',
      headers: HEADERS,
    };

    const proxyReq = protocol.request(options, (proxyRes) => {
      // Follow redirects (Google Sheets returns 301/302)
      if ((proxyRes.statusCode === 301 || proxyRes.statusCode === 302 || proxyRes.statusCode === 307)
          && proxyRes.headers.location && redirectsLeft > 0) {
        proxyRes.resume();
        const redirectTo = proxyRes.headers.location.startsWith('http')
          ? proxyRes.headers.location
          : `${parsedTarget.protocol}//${parsedTarget.host}${proxyRes.headers.location}`;
        console.log(`[TrademarkProxy] Redirect → ${redirectTo}`);
        return fetchUrl(redirectTo, redirectsLeft - 1);
      }

      console.log(`[TrademarkProxy] ← ${proxyRes.statusCode}`);
      res.writeHead(proxyRes.statusCode, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-cache',
      });
      proxyRes.pipe(res);
    });

    proxyReq.on('error', (err) => {
      console.error(`[TrademarkProxy Error] ${err.message}`);
      sendError(res, 502, `Trademark fetch error: ${err.message}`);
    });
    proxyReq.setTimeout(30000, () => {
      proxyReq.destroy();
      sendError(res, 504, 'Trademark CSV fetch timeout (30s)');
    });
    proxyReq.end();
  }

  console.log(`[TrademarkProxy] → ${targetUrl}`);
  fetchUrl(targetUrl, 5);
}

// ─── GPT Proxy Handler ──────────────────────────────────────────────
function handleGptProxy(req, res) {
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('error', () => sendError(res, 400, 'Request read error'));

  req.on('end', () => {
    let payload;
    try {
      payload = JSON.parse(body);
    } catch (e) {
      sendError(res, 400, `Invalid JSON: ${e.message}`);
      return;
    }

    const targetUrl = payload._targetUrl;
    const apiKey = payload._apiKey || '';

    if (!targetUrl) {
      sendError(res, 400, 'Missing _targetUrl');
      return;
    }

    // Remove internal proxy fields before forwarding
    delete payload._targetUrl;
    delete payload._apiKey;

    let parsedTarget;
    try {
      parsedTarget = new URL(targetUrl);
    } catch (e) {
      sendError(res, 400, `Invalid target URL: ${targetUrl}`);
      return;
    }

    const protocol = parsedTarget.protocol === 'https:' ? https : http;
    const postData = JSON.stringify(payload);

    console.log(`[Proxy] → ${parsedTarget.hostname}${parsedTarget.pathname} (model: ${payload.model})`);

    const options = {
      hostname: parsedTarget.hostname,
      port: parsedTarget.port || (parsedTarget.protocol === 'https:' ? 443 : 80),
      path: parsedTarget.pathname + (parsedTarget.search || ''),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        'Authorization': `Bearer ${apiKey}`,
      },
    };

    let responseSent = false;

    const proxyReq = protocol.request(options, (proxyRes) => {
      if (responseSent) return;
      responseSent = true;

      console.log(`[Proxy] ← ${proxyRes.statusCode}`);

      res.writeHead(proxyRes.statusCode, {
        'Content-Type': proxyRes.headers['content-type'] || 'application/json',
        'Access-Control-Allow-Origin': '*',
      });

      proxyRes.pipe(res);
    });

    // Handle proxy errors gracefully
    proxyReq.on('error', (err) => {
      console.error(`[Proxy Error] ${err.message}`);
      if (!responseSent) {
        responseSent = true;
        sendError(res, 502, `Proxy connection error: ${err.message}`);
      }
    });

    proxyReq.on('timeout', () => {
      console.error('[Proxy] Request timeout (120s)');
      proxyReq.destroy();
      if (!responseSent) {
        responseSent = true;
        sendError(res, 504, 'Proxy timeout (120s) — GPT API không phản hồi');
      }
    });

    proxyReq.setTimeout(180000); // 180 second timeout for reasoning models
    proxyReq.write(postData);
    proxyReq.end();
  });
}

// ─── Config Handlers ────────────────────────────────────────────────
const CONFIG_PATH = path.join(__dirname, 'config.json');

function handleConfigGet(req, res) {
  try {
    if (!fs.existsSync(CONFIG_PATH)) {
      sendError(res, 404, 'config.json not found');
      return;
    }
    const data = fs.readFileSync(CONFIG_PATH, 'utf8');
    const config = JSON.parse(data);
    if (config.auth) {
      delete config.auth; // Prevent leaking credentials
    }
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(JSON.stringify(config));
  } catch (err) {
    sendError(res, 500, `Config read error: ${err.message}`);
  }
}

function handleConfigPost(req, res) {
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    let incoming;
    try {
      incoming = JSON.parse(body);
    } catch (e) {
      sendError(res, 400, `Invalid JSON: ${e.message}`);
      return;
    }

    // Read existing config
    let existing = {};
    try {
      if (fs.existsSync(CONFIG_PATH)) {
        existing = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
      }
    } catch (_) { /* start fresh */ }

    // Deep merge incoming into existing
    const merged = deepMerge(existing, incoming);

    // Write back
    try {
      fs.writeFileSync(CONFIG_PATH, JSON.stringify(merged, null, 2), 'utf8');
      console.log('[Config] Saved config.json');
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify(merged));
    } catch (err) {
      sendError(res, 500, `Config write error: ${err.message}`);
    }
  });
}

function handleLogin(req, res) {
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    let incoming;
    try {
      incoming = JSON.parse(body);
    } catch (e) {
      sendError(res, 400, `Invalid JSON: ${e.message}`);
      return;
    }

    let config = {};
    try {
      if (fs.existsSync(CONFIG_PATH)) {
        config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
      }
    } catch (_) {}

    const auth = config.auth || { username: '', password: '' };

    if (incoming.username === auth.username && incoming.password === auth.password) {
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify({ success: true, token: 'login_ok' }));
    } else {
      sendError(res, 401, 'Invalid username or password');
    }
  });
}

function deepMerge(target, source) {
  const result = { ...target };
  for (const key of Object.keys(source)) {
    if (
      source[key] && typeof source[key] === 'object' && !Array.isArray(source[key]) &&
      target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])
    ) {
      result[key] = deepMerge(target[key], source[key]);
    } else {
      result[key] = source[key];
    }
  }
  return result;
}

function sendError(res, statusCode, message) {
  try {
    if (!res.headersSent) {
      res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    }
    res.end(JSON.stringify({ error: { message } }));
  } catch (_) {
    // Response already closed, ignore
  }
}

// ─── Uncaught error handler ─────────────────────────────────────────
process.on('uncaughtException', (err) => {
  console.error('[Uncaught]', err.message);
  // Don't crash the server
});

server.listen(PORT, () => {
  console.log(`\n🚀 POD Listing Assistant running at http://localhost:${PORT}`);
  console.log(`📡 GPT API proxy available at http://localhost:${PORT}/api/gpt\n`);
});
