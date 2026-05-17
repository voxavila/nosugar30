// No Sugar 30 — tiny Express server with JSON file persistence.
// Serves the SPA + a small JSON API over the LAN so phone + desktop share data.

const fs = require('fs');
const path = require('path');
const http = require('http');

const PORT = process.env.PORT || 5180;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const LOG_PATH = path.join(DATA_DIR, 'log.json');
const PLAN_PATH = path.join(DATA_DIR, 'plan.json');
const GROCERY_PATH = path.join(DATA_DIR, 'grocery.json');
const INSTRUCTIONS_PATH = path.join(DATA_DIR, 'instructions.json');
const SRC_DIR = path.join(ROOT, 'src');

if (!fs.existsSync(LOG_PATH)) fs.writeFileSync(LOG_PATH, '{}');

function readJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return {}; }
}
function writeJson(p, obj) {
  fs.writeFileSync(p, JSON.stringify(obj, null, 2));
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

function serveStatic(req, res) {
  let rel = req.url.split('?')[0];
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.join(SRC_DIR, rel);
  if (!file.startsWith(SRC_DIR)) return send(res, 403, 'forbidden', 'text/plain');
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'not found', 'text/plain');
    const ext = path.extname(file).toLowerCase();
    send(res, 200, buf, MIME[ext] || 'application/octet-stream');
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];

  // API
  if (url === '/api/plan' && req.method === 'GET') {
    return send(res, 200, JSON.stringify(readJson(PLAN_PATH)));
  }
  if (url === '/api/grocery' && req.method === 'GET') {
    return send(res, 200, JSON.stringify(readJson(GROCERY_PATH)));
  }
  if (url === '/api/instructions' && req.method === 'GET') {
    return send(res, 200, JSON.stringify(readJson(INSTRUCTIONS_PATH)));
  }
  if (url === '/api/log' && req.method === 'GET') {
    return send(res, 200, JSON.stringify(readJson(LOG_PATH)));
  }
  if (url === '/api/log' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const { date, ...entry } = JSON.parse(body);
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return send(res, 400, JSON.stringify({ error: 'bad date' }));
      }
      const log = readJson(LOG_PATH);
      log[date] = { ...(log[date] || {}), ...entry, updatedAt: new Date().toISOString() };
      writeJson(LOG_PATH, log);
      return send(res, 200, JSON.stringify({ ok: true, day: log[date] }));
    } catch (e) {
      return send(res, 500, JSON.stringify({ error: String(e) }));
    }
  }
  if (url === '/api/log' && req.method === 'DELETE') {
    try {
      const body = await readBody(req);
      const { date } = JSON.parse(body);
      const log = readJson(LOG_PATH);
      delete log[date];
      writeJson(LOG_PATH, log);
      return send(res, 200, JSON.stringify({ ok: true }));
    } catch (e) {
      return send(res, 500, JSON.stringify({ error: String(e) }));
    }
  }

  // Static
  serveStatic(req, res);
});

server.listen(PORT, '0.0.0.0', () => {
  const addrs = Object.values(require('os').networkInterfaces())
    .flat()
    .filter(i => i && i.family === 'IPv4' && !i.internal)
    .map(i => i.address);
  console.log(`No Sugar 30 listening on:`);
  console.log(`  http://localhost:${PORT}`);
  addrs.forEach(a => console.log(`  http://${a}:${PORT}`));
});
