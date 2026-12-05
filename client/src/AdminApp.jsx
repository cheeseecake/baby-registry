import { useState, useEffect } from 'react';
import { get, post, put, patch, del, getToken, setToken, clearToken } from './api.js';

const TABS = [
  { key: 'items', label: '🎁 Wishlist Items' },
  { key: 'claims', label: '💰 Contributions & PayNow' },
  { key: 'event', label: '⚙️ Event Settings' }
];

const CATEGORIES = [
  { value: 'sleigh', label: 'Big-Ticket Gifts' },
  { value: 'stocking-stuffers', label: 'Stocking Stuffers' },
  { value: 'cozy-wear', label: 'Cozy Wear' },
  { value: 'playtime', label: 'Playtime & Gear' }
];

export default function AdminApp() {
  const [token, setTokenState] = useState(getToken());
  const [loginPw, setLoginPw] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState('items');
  const [state, setState] = useState(null); // { items, claims, config }
  const [busy, setBusy] = useState(false);

  const loadAll = async () => {
    const [items, claims, config] = await Promise.all([
      get('/api/admin/items'), get('/api/admin/claims'), get('/api/admin/config')
    ]);
    setState({ items: items.items || [], claims: claims.claims || [], config });
  };

  useEffect(() => {
    if (token) loadAll().catch((err) => setLoginError(err.message));
  }, [token]);

  const login = async () => {
    setBusy(true);
    try {
      const res = await post('/api/admin/login', { password: loginPw });
      setToken(res.token);
      setTokenState(res.token);
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const logout = () => { clearToken(); setTokenState(null); setState(null); };

  if (!token || !state) {
    return (
      <main className="admin-login-wrap">
        <form className="admin-login-card" onSubmit={(e) => { e.preventDefault(); login(); }}>
          <h1>🧸 Registry Admin</h1>
          <p>Password-protected admin area. Wishlist items, contributions & event settings live here.</p>
          {token ? (
            <p className="admin-error">Your session expired — please sign in again.</p>
          ) : null}
          <input type="password" className="input" placeholder="Enter password" value={loginPw}
            onChange={(e) => setLoginPw(e.target.value)} autoFocus required />
          {loginError && <div className="admin-error">⚠️ {loginError}</div>}
          <button type="submit" className="btn-primary" style={{ marginTop: 14 }} disabled={busy}>
            {busy ? 'Checking…' : 'Sign In 🔒'}
          </button>
          <div className="admin-hint">Default password: <code>admin123</code> — change it right after logging in!</div>
        </form>
      </main>
    );
  }

  return (
    <div className="admin-body">
      <header className="admin-bar">
        <span className="brand">🧸 Registry Admin</span>
        <span className="header-spacer" />
        <button type="button" onClick={logout}>Log out 🚪</button>
      </header>

      <div className="wrap" style={{ paddingTop: 20 }}>
        <nav className="admin-tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key}
              className={`admin-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </nav>

        <main style={{ paddingBottom: 40 }}>
          {tab === 'items' && <ItemsPanel state={state} refresh={loadAll} />}
          {tab === 'claims' && <ClaimsPanel state={state} refresh={loadAll} />}
          {tab === 'event' && <EventPanel config={state.config} refresh={loadAll} />}
        </main>
      </div>
    </div>
  );
}

/* ---------------- Item Manager (CRUD + reorder) ---------------- */

function ItemsPanel({ state, refresh }) {
  const { items } = state;
  const [editing, setEditing] = useState(null); // item being edited, or {} for a new one
  const form = editing || {};
  const [err, setErr] = useState('');

  const setField = (key, value) => setEditing((e) => ({ ...e, [key]: value }));

  const saveItem = async () => {
    if (!form.title?.trim()) return setErr('Title is required.');
    setBusyLocal(true);
    try {
      const payload = {
        title: form.title.trim(), category: form.category || 'stocking-stuffers',
        image: form.image || null, priceSGD: Number(form.priceSGD) || 0, needed: Math.max(1, Number(form.needed) || 1),
        note: (form.note || '').trim(), link: (form.link || '').trim() || null, wildcard: !!form.wildcard
      };
      if (editing?.id) await put(`/api/admin/items/${editing.id}`, payload);
      else { delete payload.id; await post('/api/admin/items', payload); }
      setEditing(null);
      refresh();
    } catch (e2) { setErr(e2.message); } finally { setBusyLocal(false); }
  };

  const [busyLocal, setBusyLocal] = useState(false);

  const moveItem = async (index, delta) => {
    const ids = items.map((i) => i.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    await post('/api/admin/items/reorder', { ids });
    refresh();
  };

  const uploadImage = async (file) => {
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = reject;
      fr.readAsDataURL(file);
    });
    setErr('');
    const res = await post('/api/admin/upload', { name: file.name, data: dataUrl });
    setField('image', res.url);
  };

  return (
    <section className="admin-panel">
      <h2>🎁 Item Manager — Add / Edit / Reorder / Delete</h2>
      {err && <div className="admin-error">⚠️ {err}</div>}
      {!editing ? (
        <>
          <button type="button" className="btn-mini" onClick={() => setEditing({ title: '', category: 'stocking-stuffers', priceSGD: 0, needed: 1, image: '', note: '', link: '' })}>
            ＋ Add new wishlist item
          </button>
          <table className="admin-table" style={{ marginTop: 16 }}>
            <thead><tr><th>#</th><th>Item</th><th>Category</th><th>Est. price (internal)</th><th>Needed</th><th></th></tr></thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={item.id}>
                  <td>{index + 1}</td>
                  <td>
                    <strong>{item.title}</strong>
                    {item.wildcard && <span className="tag gold" style={{ marginLeft: 8 }}>Wildcard</span>}
                    {item.image && <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>🖼 image set</div>}
                  </td>
                  <td style={{ fontSize: '0.82rem' }}>{item.category}</td>
                  <td>{item.priceSGD != null ? `$${Number(item.priceSGD).toFixed(2)}` : '—'}</td>
                  <td>×{item.needed}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button type="button" title="Move up" onClick={() => moveItem(index, -1)}>↑</button>
                    <button type="button" title="Move down" onClick={() => moveItem(index, +1)}>↓</button>
                    <button type="button" style={{ marginLeft: 6 }} onClick={() => setEditing({ ...item })}>✏️ Edit</button>
                    <button type="button" className="danger" style={{ marginLeft: 4 }}
                      onClick={() => { if (window.confirm(`Delete "${item.title}"?`)) del(`/api/admin/items/${item.id}`).then(refresh); }}>🗑 Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <form style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); saveItem(); }}>
          <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--forest)', fontSize: '1.05rem' }}>{editing?.id ? `Editing: ${editing.title}` : 'New item'}</h3>
          <div className="form-grid">
            <div><label className="field-label" htmlFor="i-title">Title *</label><input id="i-title" className="input" value={form.title || ''} onChange={(e) => setField('title', e.target.value)} required /></div>
            <div><label className="field-label" htmlFor="i-cat">Category</label>
              <select id="i-cat" className="select" value={form.category} onChange={(e) => setField('category', e.target.value)}>
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select></div>
            <div><label className="field-label" htmlFor="i-price">Est. price (SGD — internal, used for PayNow caps)</label><input id="i-price" type="number" step="0.01" min="0" className="input" value={form.priceSGD ?? ''} onChange={(e) => setField('priceSGD', e.target.value)} /></div>
            <div><label className="field-label" htmlFor="i-needed">Needed qty</label><input id="i-needed" type="number" min="1" className="input" value={form.needed ?? 1} onChange={(e) => setField('needed', e.target.value)} /></div>
            <div><label className="field-label" htmlFor="i-link">Store link (optional)</label><input id="i-link" className="input" placeholder="https://…" value={form.link || ''} onChange={(e) => setField('link', e.target.value)} /></div>
          </div>
          <div style={{ marginTop: 12 }}>
            <label className="field-label" htmlFor="i-note">Parent note (shown on card)</label>
            <textarea id="i-note" className="textarea" value={form.note || ''} onChange={(e) => setField('note', e.target.value)} />
          </div>
          <div style={{ marginTop: 12 }}>
            <label className="field-label">Image — paste URL or upload a file</label>
            <div className="upload-row">
              <input className="input" style={{ flex: 1 }} placeholder="/uploads/… or https://…" value={form.image || ''} onChange={(e) => setField('image', e.target.value)} />
              <input type="file" accept="image/*" style={{ display: 'none' }} id="i-file"
                onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0])} />
              <label htmlFor="i-file" className="btn-mini" style={{ cursor: 'pointer', display: 'inline-block' }}>📤 Upload file</label>
            </div>
          </div>
          <label className="check-row" style={{ marginTop: 8 }}>
            <input type="checkbox" checked={!!form.wildcard} onChange={(e) => setField('wildcard', e.target.checked)} />
            <span>Wildcard card (Dealer’s Choice — pinned at top, never locked)</span>
          </label>
          <div style={{ marginTop: 14 }}>
            <button type="submit" className="btn-mini" disabled={busyLocal}>{busyLocal ? 'Saving…' : '💾 Save item'}</button>{' '}
            <button type="button" className="admin-actions-btn" style={{ marginLeft: 8, border: '1.5px solid var(--line)', borderRadius: 10, padding: '7px 13px', fontWeight: 700 }}
              onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}

/* ---------------- Contributions & PayNow Tracker ---------------- */

function ClaimsPanel({ state, refresh }) {
  const { claims, items } = state;
  const itemById = Object.fromEntries(items.map((i) => [i.id, i]));
  const pendingCash = claims.filter((c) => c.status === 'pending' && c.path === 'B').reduce((s, c) => s + (Number(c.cashAmount) || 0), 0);

  const act = async (id, action) => {
    await patch(`/api/admin/claims/${id}`, { action });
    refresh();
  };

  const removeClaim = async (id) => {
    if (window.confirm('Remove this claim? It will return to the pool.')) return;
    act(id, 'delete');
  };

  return (
    <section className="admin-panel">
      <h2>💰 Contributions & PayNow Tracker</h2>
      <div className="stat-row">
        <StatCard num={claims.filter((c) => c.status === 'pending').length} label="Pending verification" />
        <StatCard num={`$${pendingCash.toFixed(2)}`} label="Unverified cash" />
        <StatCard num={claims.filter((c) => c.status === 'approved').length} label="Approved claims" />
        <StatCard num={claims.length} label="Total contributions" />
      </div>

      {claims.length ? (
        <table className="admin-table">
          <thead><tr><th>Item</th><th>From</th><th>Gifted</th><th>Status</th><th>Date</th><th></th></tr></thead>
          <tbody>
            {claims.map((c) => {
              const item = itemById[c.itemId];
              return (
                <tr key={c.id}>
                  <td><strong>{item?.title || c.itemId}</strong>{item?.wildcard && <span className="tag gold">✨</span>}</td>
                  <td>{c.guestName || <em style={{ color: 'var(--muted)' }}>anonymous</em>}<div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>{c.wish ? `“${c.wish.slice(0, 40)}”` : ''}</div></td>
                  <td>{c.path === 'A' ? <span className="tag green">📦 {c.qty} unit(s){c.buyElsewhere ? ' (brought)' : ''}</span>
                    : <span className="tag gold">💝 ${Number(c.cashAmount).toFixed(2)} PayNow</span>}</td>
                  <td>{c.status === 'pending' ? <span className="tag pending">⏳ Pending</span> : c.status === 'approved' ? <span className="tag green">✅ Approved</span> : <span className="tag red">Released</span>}</td>
                  <td style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{new Date(c.createdAt).toLocaleString('en-GB')}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {c.status === 'pending' && c.path === 'B' && <button type="button" onClick={() => act(c.id, 'verify')}>✅ Verify</button>}
                    {c.status !== 'released' && <button type="button" className="danger" onClick={() => removeClaim(c.id)}>Release / Delete</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="empty-note">No contributions yet — thank you to everyone who chips in! 💛</p>
      )}
    </section>
  );
}

/* ---------------- Event Settings ---------------- */

function EventPanel({ config, refresh }) {
  const [form, setForm] = useState({
    location: config.location || '', contact: config.contact || '', paynowUEN: config.paynowUEN || '',
    eventDate: toLocalInput(config.eventDate), snowfallDefault: !!config.snowfallDefault, spoilerMode: !!config.spoilerMode
  });
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');

  const save = async () => {
    await put('/api/admin/config', {
      location: form.location.trim(), contact: form.contact.trim(), paynowUEN: form.paynowUEN.trim(),
      eventDate: fromLocalInput(form.eventDate), snowfallDefault: !!form.snowfallDefault, spoilerMode: !!form.spoilerMode
    });
    refresh();
    setMsg('✅ Event details saved!');
  };

  const changePassword = async () => {
    await put('/api/admin/config', { adminPassword: pw });
    clearToken();
    window.location.reload(); // forces re-login with the new token state
  };

  return (
    <section className="admin-panel">
      <h2>⚙️ Event Details & Settings</h2>
      {msg && <p style={{ fontWeight: 700, color: 'var(--forest)', margin: '0 0 14px' }}>{msg}</p>}

      <div className="form-grid">
        <div><label className="field-label" htmlFor="e-loc">Event location (shown on public page)</label><input id="e-loc" className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
        <div><label className="field-label" htmlFor="e-contact">Contact (email/WhatsApp shown on footer)</label><input id="e-contact" className="input" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></div>
        <div><label className="field-label" htmlFor="e-uen">PayNow UEN / number</label><input id="e-uen" className="input" value={form.paynowUEN} onChange={(e) => setForm({ ...form, paynowUEN: e.target.value })} /></div>
      </div>

      <div className="form-grid" style={{ marginTop: 12 }}>
        <div><label className="field-label" htmlFor="e-event">Event date & time (SGT — internal record only)</label><input id="e-event" type="datetime-local" className="input" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} /></div>
      </div>

      <div style={{ marginTop: 16 }}>
        <label className="check-row">
          <input type="checkbox" checked={form.snowfallDefault} onChange={(e) => setForm({ ...form, snowfallDefault: e.target.checked })} />
          <span>❄️ Snowfall on by default (guests can still toggle it off)</span>
        </label>
        <label className="check-row">
          <input type="checkbox" checked={form.spoilerMode} onChange={(e) => setForm({ ...form, spoilerMode: e.target.checked })} />
          <span>🎁 Surprise Mode — hide gift details & contributor names on the public site</span>
        </label>
      </div>

      <button type="button" className="btn-mini" style={{ marginTop: 14 }} onClick={save}>💾 Save settings</button>

      <div style={{ marginTop: 26, borderTop: '1px solid #EDE7DB', paddingTop: 18 }}>
        <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--forest)', fontSize: '1.05rem' }}>🔒 Change admin password</h3>
        <input type="password" className="input" placeholder="New password (min 4 chars)" value={pw} onChange={(e) => setPw(e.target.value)} style={{ maxWidth: 260 }} />{' '}
        <button type="button" className="btn-mini" disabled={pw.length < 4} onClick={changePassword}>Change</button>
        <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: '6px 0 0' }}>You’ll be signed out automatically after changing it.</p>
      </div>
    </section>
  );
}

/* ---------------- small bits ---------------- */

function StatCard({ num, label }) {
  return (
    <div className="stat-card">
      <span className="num">{num}</span>
      <span className="lab">{label}</span>
    </div>
  );
}

/** ISO -> value for datetime-local inputs (treated as SGT wall time). */
function toLocalInput(iso) {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  const d = new Date(ms + 8 * 3600e3); // shift epoch so UTC getters show SGT wall clock
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** datetime-local value -> ISO instant with SGT offset. */
function fromLocalInput(value) {
  if (!value) return '';
  const base = value.length === 16 ? `${value}:00` : value; // normalize to seconds
  return `${base}+08:00`;
}