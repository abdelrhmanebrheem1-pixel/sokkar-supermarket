// أدوات الاختبار: محاكاة D1 (فوق node:sqlite) وKV وASSETS لتشغيل الـ Worker الحقيقي بدون Wrangler
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../src/index.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const norm = (v) => (v === undefined ? null : v);

export function createD1() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (const f of readdirSync(join(ROOT, 'migrations')).filter((x) => x.endsWith('.sql')).sort()) db.exec(readFileSync(join(ROOT, 'migrations', f), 'utf8'));
  class Stmt {
    constructor(sql) { this.sql = sql; this.params = []; }
    bind(...p) { this.params = p.map(norm); return this; }
    prepared() { let args = []; const sql = this.sql.replace(/\?(\d+)/g, (_, n) => { args.push(this.params[Number(n) - 1]); return '?'; }); return { statement: db.prepare(sql), args: args.length ? args : this.params }; }
    async all() { const { statement, args } = this.prepared(); const rows = statement.all(...args).map((r) => ({ ...r })); return { results: rows, meta: {} }; }
    async first() { const { statement, args } = this.prepared(); const r = statement.get(...args); return r ? { ...r } : null; }
    async run() { const { statement, args } = this.prepared(); const r = statement.run(...args); return { results: [], meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }
    _exec() { const { statement, args } = this.prepared(); return /\bRETURNING\b|^\s*SELECT/i.test(this.sql) ? { results: statement.all(...args).map((r) => ({ ...r })), meta: {} } : { results: [], meta: { changes: statement.run(...args).changes } }; }
  }
  return {
    raw: db,
    prepare: (sql) => new Stmt(sql),
    async batch(stmts) {
      db.exec('BEGIN');
      try { const out = stmts.map((s) => s._exec()); db.exec('COMMIT'); return out; }
      catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  };
}
export function createKV() {
  const m = new Map();
  return { m, async put(k, v, o) { m.set(k, { v, meta: o?.metadata }); }, async getWithMetadata(k) { const e = m.get(k); return e ? { value: e.v, metadata: e.meta } : { value: null, metadata: null }; }, async delete(k) { m.delete(k); } };
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
export const ASSETS = {
  async fetch(req) {
    let p = new URL(req.url).pathname; if (p.endsWith('/')) p += 'index.html';
    const f = join(ROOT, 'public', p);
    if (!f.startsWith(join(ROOT, 'public')) || !existsSync(f) || statSync(f).isDirectory()) return new Response('nf', { status: 404 });
    return new Response(readFileSync(f), { headers: { 'content-type': TYPES[extname(f)] || 'application/octet-stream' } });
  },
};

export function createApp(extraEnv = {}) {
  const env = { DB: createD1(), MEDIA_KV: createKV(), ASSETS, ADMIN_SETUP_TOKEN: 'test-setup-token-1234567890', MAX_IMAGE_BYTES: '200000', MAX_TOTAL_MEDIA_MB: '5', SESSION_DAYS: '1', ...extraEnv };
  const jars = {};
  let ipCounter = 0;
  async function call(method, path, { body, jar = 'default', raw, headers = {}, csrf = true, ip } = {}) {
    const h = new Headers({ 'cf-connecting-ip': ip || `10.0.${Math.floor(ipCounter / 250)}.${ipCounter++ % 250}`, ...headers });
    if (csrf) h.set('x-requested-with', 'aurora');
    const cookie = Object.entries(jars[jar] || {}).map(([k, v]) => `${k}=${v}`).join('; ');
    if (cookie) h.set('cookie', cookie);
    let payload;
    if (raw !== undefined) payload = raw; else if (body !== undefined) { h.set('content-type', 'application/json'); payload = JSON.stringify(body); }
    const res = await worker.fetch(new Request('https://shop.test' + path, { method, headers: h, body: payload }), env);
    for (const c of res.headers.getSetCookie?.() || []) { const [kv, ...attrs] = c.split(';'); const [k, v] = kv.split('='); jars[jar] = jars[jar] || {}; if (/Max-Age=0/i.test(c)) delete jars[jar][k]; else jars[jar][k] = v; }
    const text = await res.text(); let data = null; try { data = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, data, text, headers: res.headers };
  }
  return { env, call, jars };
}
export const fx = (name) => readFileSync(join(ROOT, 'tests/fixtures', name));
