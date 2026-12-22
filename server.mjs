// Serves the Lucky site and stores requests from the form in SQLite. Needs Node 22.13 or newer, no packages.
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {dirname, extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';

const root = dirname(fileURLToPath(import.meta.url));
const file = resolve(process.env.LUCKY_DB_PATH || resolve(root, 'data', 'leads.sqlite'));
await mkdir(dirname(file), {recursive: true, mode: 0o700});
const db = new DatabaseSync(file);
db.exec(`PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY, received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, intent TEXT, lang TEXT, name TEXT, contact TEXT,
  place TEXT, shop TEXT, kind TEXT, packs TEXT, note TEXT)`);
const add = db.prepare(`INSERT INTO requests (id,intent,lang,name,contact,place,shop,kind,packs,note) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`);

const TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp'};
const reply = (res, code, ok) => { res.writeHead(code, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}); res.end(JSON.stringify({ok})); };

function clean(b) {
  if (!b || typeof b !== 'object') return null;
  const max = {id: 24, intent: 4, lang: 2, name: 120, contact: 120, place: 120, shop: 140, kind: 20, note: 1000}, o = {};
  for (const [k, n] of Object.entries(max)) { const v = b[k] ?? ''; if (typeof v !== 'string' || v.length > n) return null; o[k] = v.trim(); }
  if (!/^[a-f0-9]{24}$/.test(o.id) || !['buy', 'sell'].includes(o.intent) || !['en', 'km'].includes(o.lang)) return null;
  if (!o.name || !o.contact || !o.place || (o.intent === 'sell' && !o.shop)) return null;
  if (!Array.isArray(b.packs) || b.packs.length > 8 || b.packs.some(p => typeof p !== 'string' || p.length > 80)) return null;
  o.packs = b.packs.join(' | ');
  return o;
}

createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/api/leads') {
      if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) return reply(res, 405, false);
      let raw = '';
      for await (const c of req.setEncoding('utf8')) { raw += c; if (raw.length > 12000) return reply(res, 413, false); }
      let body; try { body = JSON.parse(raw); } catch { return reply(res, 400, false); }
      const l = clean(body);
      if (!l) return reply(res, 400, false);
      add.run(l.id, l.intent, l.lang, l.name, l.contact, l.place, l.shop, l.kind, l.packs, l.note);
      return reply(res, 201, true);
    }
    const f = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    const allowed = f === resolve(root, 'index.html') || ['css', 'js', 'img'].some(d => f.startsWith(resolve(root, d) + sep));
    if (!allowed || !TYPES[extname(f)] || !['GET', 'HEAD'].includes(req.method)) return reply(res, 404, false);
    const data = await readFile(f);
    res.writeHead(200, {'Content-Type': TYPES[extname(f)], 'Content-Length': data.length, 'Cache-Control': extname(f) === '.webp' ? 'public, max-age=604800' : 'no-cache'});
    res.end(req.method === 'GET' ? data : undefined);
  } catch (e) {
    if (e.code !== 'ENOENT') console.error(e);
    if (!res.headersSent) reply(res, e.code === 'ENOENT' ? 404 : 500, false); else res.end();
  }
}).listen(+(process.env.PORT || 4391), process.env.HOST || '127.0.0.1', function () { console.log('Lucky is running on port', this.address().port); });
