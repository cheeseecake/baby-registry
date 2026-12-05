import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadStore, saveStore, UPLOAD_DIR, SERVER_DIR } from './store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(SERVER_DIR, '..', 'client', 'dist');

const store = loadStore();
let adminToken = crypto.randomBytes(16).toString('hex');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
app.use(express.json({ limit: '15mb' }));

/* ---------------- helpers ---------------- */

const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const uid = () => crypto.randomBytes(4).toString('hex');
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

function getItem(id) {
  return store.items.find((i) => i.id === id);
}

/** Aggregate claimed units & funded cash for one item. */
function itemStats(itemId) {
  let claimedUnits = 0;
  let funded = 0;
  let pendingCash = 0;
  for (const c of store.claims.filter((c) => c.itemId === itemId)) {
    if (c.status === 'released') continue;
    if (c.path === 'A' && c.status !== 'pending') claimedUnits += Number(c.qty) || 0;
    if (c.path === 'B' && c.status !== 'pending') funded += Number(c.cashAmount) || 0;
    if (c.path === 'B' && c.status === 'pending') pendingCash += Number(c.cashAmount) || 0;
  }
  return { claimedUnits, funded, pendingCash };
}

/** Public item payloads — no prices/estimates are ever rendered by the client. */
function buildPublicItems() {
  const spoiler = !!store.config.spoilerMode;
  return store.items.map((item) => {
    const stats = itemStats(item.id);
    if (item.wildcard) {
      return { ...item, claimedUnits: 0, funded: 0, pendingCash: 0, locked: false };
    }
    if (spoiler) {
      return {
        id: item.id, category: item.category, title: '🎁 Surprise!', image: null,
        priceSGD: null, needed: item.needed, claimedUnits: 0, funded: 0, pendingCash: 0,
        link: null, note: 'A surprise! Details unlock after the party 🎁', locked: true
      };
    }
    return {
      id: item.id, category: item.category, title: item.title, image: item.image || null,
      priceSGD: item.priceSGD, needed: item.needed, claimedUnits: stats.claimedUnits,
      funded: round2(stats.funded), pendingCash: round2(stats.pendingCash),
      link: item.link || null, note: item.note || '', locked: false
    };
  });
}

function wishEntries() {
  const seen = new Map();
  const add = (src) => {
    if (!src) return;
    const key = (String(src.name || '').trim().toLowerCase() || 'secret');
    const entry = seen.get(key) || { name: src.name || null, message: null, date: src.createdAt, vote: null };
    if (src.wish && !entry.message) entry.message = String(src.wish).trim();
    if (src.teamVote && !entry.vote) entry.vote = src.teamVote;
    if (!entry.name && src.name) entry.name = src.name;
    seen.set(key, entry);
  };
  for (const c of store.claims) add(c);
  const entries = [...seen.values()];
  const votes = { boy: 0, girl: 0 };
  for (const e of entries) if (e.vote === 'boy' || e.vote === 'girl') votes[e.vote]++;
  return { wishes: entries, votes };
}

function pushEvent(text) {
  store.events.unshift({ id: uid(), text, at: new Date().toISOString() });
  if (store.events.length > 40) store.events.length = 40;
}

const CATEGORY_LABELS = {
  sleigh: 'Big-Ticket Gifts',
  'stocking-stuffers': 'Stocking Stuffers',
  'cozy-wear': 'Cozy Wear',
  'playtime': 'Playtime & Gear'
};

/* ---------------- public API ---------------- */

function sanitizeEventText(text) {
  if (!store.config.spoilerMode) return text;
  return String(text)
    .replace(/“[^”]*”/g, 'a surprise gift')
    .replace(/\d+ pax|\d+ of us/g, 'them')
    .replace(/\b([A-Z][a-z]+(?: [A-Z][a-z]+)?)\b/g, 'Someone');
}

app.get('/api/state', (req, res) => {
  const items = buildPublicItems();

  let percent = 0;
  let claimedValue = 0;
  let neededValue = 0;
  for (const item of store.items) {
    if (item.wildcard) continue;
    const price = Number(item.priceSGD) || 1;
    neededValue += price * (Number(item.needed) || 1);
    const stats = itemStats(item.id);
    claimedValue += Math.min(price * (Number(item.needed) || 1), price * stats.claimedUnits + stats.funded);
  }
  percent = neededValue > 0 ? Math.min(100, Math.round((claimedValue / neededValue) * 100)) : 0;

  res.json({
    config: {
      eventName: store.config.eventName,
      subline: store.config.subline,
      location: store.config.location,
      contact: store.config.contact || null,
      paynowUEN: store.config.paynowUEN || null,
      snowfallDefault: store.config.spoilerMode ? false : (store.config.snowfallDefault !== false)
    },
    progress: { percent },
    items,
    wishTree: wishEntries(),
    events: store.events.slice(0, 8).map((e) => ({ ...e, text: sanitizeEventText(e.text) }))
  });
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

function cleanName(name, max = 80) {
  const v = String(name || '').trim().slice(0, max);
  return v || null;
}

app.post('/api/claim', (req, res) => {
  const b = req.body || {};
  const item = getItem(b.itemId);
  if (!item) return res.status(404).json({ error: 'Gift not found.' });
  const pathMode = b.path === 'B' ? 'B' : 'A';
  const name = cleanName(b.guestName, 80);
  const wish = typeof b.wish === 'string' ? b.wish.trim().slice(0, 500) : '';
  const teamVote = b.teamVote === 'boy' || b.teamVote === 'girl' ? b.teamVote : null;

  const stats = itemStats(item.id);
  const remainingUnits = Math.max(0, (Number(item.needed) || 1) - stats.claimedUnits);
  // Surprise/wildcard cards accept any amount; regular items cap at their estimated value.
  const remainingDollars = item.wildcard
    ? Infinity
    : Math.max(0, round2((Number(item.priceSGD) || 1) * (Number(item.needed) || 1) - stats.funded));

  let claim;
  if (pathMode === 'A') {
    const qty = Math.max(1, Math.min(Number(b.qty) || 1, remainingUnits));
    // Surprise/wildcard cards never lock out — always accept a gift.
    if (remainingUnits <= 0 && !item.wildcard) return res.status(409).json({ error: 'Just claimed — check out another surprise! 🎁' });
    claim = {
      id: uid(), itemId: item.id, guestName: name, path: 'A', qty, cashAmount: 0,
      buyElsewhere: !!b.buyElsewhere, status: 'approved', wish, teamVote,
      createdAt: new Date().toISOString()
    };
  } else {
    const amount = round2(Number(b.cashAmount) || 0);
    if (amount <= 0 || remainingDollars <= 0) return res.status(409).json({ error: 'Fully funded — pick another gift! 🎁' });
    const capped = Math.max(1, Math.min(amount, remainingDollars));
    claim = {
      id: uid(), itemId: item.id, guestName: name, path: 'B', qty: 0, cashAmount: capped,
      status: 'pending', wish, teamVote,
      createdAt: new Date().toISOString()
    };
  }

  store.claims.push(claim);
  const spoiler = !!store.config.spoilerMode;
  if (pathMode === 'A') {
    pushEvent(spoiler ? `🎁 ${name || 'Someone'} just claimed a gift!` : `🎁 ${name || 'Someone'} just claimed “${item.title}”!`);
  } else {
    pushEvent(`💝 ${name || 'Someone'} sent PayNow for “${spoiler ? 'a gift' : item.title}” — pending verification!`);
  }
  if (teamVote) pushEvent(`${teamVote === 'boy' ? '💙' : '💗'} ${name || 'Someone'} is Team ${teamVote.toUpperCase()} on The Wishing Tree!`);
  saveStore(store);
  res.status(201).json({ ok: true, id: claim.id });
});

/* ---------------- admin API ---------------- */

function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  if (auth === `Bearer ${adminToken}`) return next();
  return res.status(401).json({ error: 'Not authorised.' });
}

const admin = express.Router();
app.use('/api/admin', admin);

admin.post('/login', (req, res) => {
  const pw = String(req.body?.password || '');
  if (sha256(pw) === store.config.adminPasswordHash) {
    adminToken = crypto.randomBytes(16).toString('hex');
    return res.json({ ok: true, token: adminToken });
  }
  res.status(401).json({ error: 'Wrong password — try admin123 😉' });
});

admin.use(requireAdmin);

admin.get('/items', (req, res) => res.json({ items: store.items }));

const ITEM_FIELDS = ['title', 'category', 'image', 'priceSGD', 'needed', 'note', 'link', 'wildcard'];

admin.post('/items', (req, res) => {
  const b = req.body || {};
  if (!b.title) return res.status(400).json({ error: 'Title is required.' });
  const item = { id: b.id && /^[a-z0-9-]{3,60}$/i.test(b.id) ? b.id.toLowerCase() : `item-${uid()}`, order: null };
  for (const f of ITEM_FIELDS) if (b[f] !== undefined) item[f] = b[f];
  if (!CATEGORY_LABELS[item.category] && item.category !== 'wildcard') item.category = 'stocking-stuffers';
  store.items.push(item);
  saveStore(store);
  res.status(201).json({ ok: true, item });
});

admin.put('/items/:id', (req, res) => {
  const item = getItem(req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found.' });
  for (const f of ITEM_FIELDS) if (req.body[f] !== undefined) item[f] = req.body[f];
  saveStore(store);
  res.json({ ok: true, item });
});

admin.delete('/items/:id', (req, res) => {
  const before = store.items;
  store.items = store.items.filter((x) => x.id !== req.params.id);
  if (store.items.length !== before.length) { saveStore(store); return res.json({ ok: true }); }
  res.status(404).json({ error: 'Not found.' });
});

admin.post('/items/reorder', (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  if (!ids.length) return res.status(400).json({ error: 'ids array required.' });
  store.items.sort((a, b) => (ids.indexOf(a.id) === -1 ? 999 : ids.indexOf(a.id)) - (ids.indexOf(b.id) === -1 ? 999 : ids.indexOf(b.id)));
  saveStore(store);
  res.json({ ok: true });
});

admin.get('/claims', (req, res) => res.json({ claims: [...store.claims].sort((a, b) => a.createdAt > b.createdAt ? -1 : 1) }));

admin.patch('/claims/:id', (req, res) => {
  const c = store.claims.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'Not found.' });
  const action = req.body?.action || 'none';

  if (action === 'verify') {
    c.status = 'approved';
  } else if (action === 'release' || action === 'delete') {
    // Mark as released: claim steps revert, progress recalculates from remaining claims.
    c.status = 'released';
  } else if (action === 'edit') {
    if ('guestName' in req.body) c.guestName = cleanName(req.body.guestName);
    if ('note' in req.body) c.note = String(req.body.note).trim().slice(0, 300);
  }

  if (action === 'verify') pushEvent(`✅ ${c.guestName || 'Someone'}’s contribution was verified!`);
  saveStore(store);
  res.json({ ok: true });
});

admin.get('/config', (req, res) => {
  // Destructure off the password hash so it never reaches the client.
  const { adminPasswordHash: _hash, ...safe } = store.config;
  res.json(safe);
});

admin.put('/config', (req, res) => {
  const b = req.body || {};
  const allowed = ['eventName', 'subline', 'location', 'contact', 'paynowUEN', 'eventDate', 'snowfallDefault', 'spoilerMode'];
  for (const f of allowed) if (b[f] !== undefined) store.config[f] = b[f];
  if ('adminPassword' in b) {
    const pw = String(b.adminPassword || '');
    if (pw.length < 4) return res.status(400).json({ error: 'New password must be at least 4 characters.' });
    store.config.adminPasswordHash = sha256(pw);
    adminToken = crypto.randomBytes(16).toString('hex'); // force re-login everywhere
    saveStore(store);
    return res.json({ ok: true, requireRelogin: true });
  }
  saveStore(store);
  res.json({ ok: true });
});

admin.post('/upload', async (req, res) => {
  const b = req.body || {};
  const data = String(b.data || '');
  if (!data) return res.status(400).json({ error: 'No image data provided.' });
  let buf;
  try { buf = Buffer.from(data.split(',').pop(), 'base64'); } catch { return res.status(400).json({ error: 'Bad base64 payload.' }); }
  if (!buf.length || buf.length > 5 * 1024 * 1024) return res.status(400).json({ error: 'Image must be between 1 byte and 5MB.' });
  const name = (String(b.name || '').toLowerCase().match(/\.(png|jpe?g|webp|gif)$/i) || [])[1] || 'png';
  const ext = { png: '.png', jpg: '.jpg', jpeg: '.jpeg', webp: '.webp', gif: '.gif' }[name.toLowerCase()];
  const file = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  try { fs.writeFileSync(path.join(UPLOAD_DIR, file), buf); } catch { return res.status(500).json({ error: 'Write failed.' }); }
  res.json({ ok: true, url: `/uploads/${file}` });
});

admin.get('/export.csv', (req, res) => {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [];
  rows.push('# SANTA’S LITTLE HELPER — GIFT CONTRIBUTIONS EXPORT');
  rows.push(`# Generated ${new Date().toISOString()} | Event date: ${store.config.eventDate || 'TBC'}`);
  rows.push([]);

  // Wish list summary (no guest data in this section)
  rows.push(['# WISH LIST']);
  rows.push([q('Item'), q('Category'), q('Needed'), q('Claimed units'), q('Funded SGD'), q('Pending PayNow SGD')]);
  for (const item of store.items) {
    if (item.wildcard) continue;
    const s = itemStats(item.id);
    rows.push([q(item.title), q(CATEGORY_LABELS[item.category] || item.category), q(item.needed), q(s.claimedUnits), q(round2(s.funded)), q(round2(s.pendingCash))]);
  }

  // Contribution detail
  rows.push([]);
  rows.push(['# CONTRIBUTIONS']);
  rows.push([q('From'), q('Item'), q('Kind'), q('Status'), q('Wish / Guess'), q('Team Vote'), q('Date')]);
  for (const c of [...store.claims].sort((a, b) => a.createdAt > b.createdAt ? -1 : 1)) {
    const item = getItem(c.itemId);
    const kind = c.path === 'A' ? `Brought ×${c.qty}` : `PayNow $${Number(c.cashAmount).toFixed(2)}`;
    rows.push([
      q(c.guestName || ''), q(item?.title || c.itemId), q(kind), q(c.status),
      q(c.wish || ''), q(c.teamVote ? (c.teamVote === 'boy' ? 'Team Boy 💙' : 'Team Girl 💗') : ''),
      q(new Date(c.createdAt).toLocaleString('en-GB'))
    ]);
  }

  // Wishing tree — guesses submitted with gifts
  rows.push([]);
  rows.push(['# WISHING TREE']);
  rows.push([q('From'), q('Team Vote'), q('Wish'), q('Date')]);
  for (const e of [...wishEntries().wishes].sort((a, b) => a.date > b.date ? -1 : 1)) {
    rows.push([q(e.name || ''), q(e.vote || ''), q(e.message || ''), q(new Date(e.date).toLocaleString('en-GB'))]);
  }

  res.type('text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="contributions-export.csv"');
  res.send(rows.join('\n'));
});

/* ---------------- SPA fallback ---------------- */

app.use('/uploads', express.static(UPLOAD_DIR));
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { maxAge: '7d' }));
}

app.get(/.*/, (req, res) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return res.status(404).json({ error: 'Not found.' });
  const index = path.join(DIST, 'index.html');
  if (!fs.existsSync(index)) return res.status(503).send('Client not built yet — run `npm run build` in the project root.');
  res.sendFile(index);
});

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log(`🧸 Baby Registry API on http://localhost:${PORT} (admin default password: admin123)`);
});