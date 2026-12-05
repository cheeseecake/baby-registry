import { useState } from 'react';
import Modal from './Modal.jsx';
import { remainingUnits } from '../lib/helpers.js';

const QUICK_QTY = [1, 2, 3, 5];

export default function GiftModal({ item, config, onClose, onSubmitted }) {
  const [path, setPath] = useState('A');
  const [qty, setQty] = useState(1);
  const [cashAmount, setCashAmount] = useState('');
  const [buyElsewhere, setBuyElsewhere] = useState(false);
  const [teamVote, setTeamVote] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isWild = !!item.wildcard;
  const remainingU = remainingUnits(item);

  const submit = async () => {
    setBusy(true);
    try {
      if (path === 'A') {
        await onSubmitted({ itemId: item.id, path: 'A', qty, buyElsewhere, teamVote });
      } else {
        await onSubmitted({ itemId: item.id, path: 'B', cashAmount: Number(cashAmount), teamVote });
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Something went wrong — please try again.');
    } finally {
      setBusy(false);
    }
  };

  const [copied, setCopied] = useState(false);

  const copyUen = async () => {
    try {
      await navigator.clipboard.writeText(config.paynowUEN || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard unavailable — user can select manually */ }
  };

  return (
    <Modal title={`Gift: ${item.title}`}
      sub={isWild
        ? 'A surprise of your choosing — chip in any amount, or bring it along!'
        : (item.note ? `“${item.note}”` : 'Choose how you’d like to gift this.')}
      onClose={onClose}>

      <span className="field-label">How would you like to gift?</span>
      <div className="radio-row">
        <button type="button" className={`radio-card ${path === 'A' ? 'active' : ''}`} onClick={() => setPath('A')}
          aria-pressed={path === 'A'}>📦 I’ll Buy &amp; Bring It (or Ship It)</button>
        <button type="button" className={`radio-card ${path === 'B' ? 'active' : ''}`} onClick={() => setPath('B')}
          aria-pressed={path === 'B'}>💝 Chip In Cash</button>
      </div>

      {path === 'A' && (
        <div style={{ marginTop: 16 }}>
          {item.link ? (
            <a className="btn-ghost" href={item.link} target="_blank" rel="noopener noreferrer"
              style={{ display: 'inline-block', textDecoration: 'none', border: '1.5px solid var(--gold)', color: 'var(--gold-deep)', background: 'var(--gold-mist)' }}>
              🔗 Shop it directly (link opens in a new tab) ↗
            </a>
          ) : (
            <p className="card-note" style={{ margin: '0 0 12px' }}>No store link for this one — bring it from wherever you love!</p>
          )}

          <label className="check-row">
            <input type="checkbox" checked={buyElsewhere} onChange={(e) => setBuyElsewhere(e.target.checked)} />
            <span>I’ll source / buy this elsewhere too (still counts toward the gift!)</span>
          </label>

          {!isWild && remainingU > 0 && (
            <>
              <span className="field-label">How many are you gifting?</span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {QUICK_QTY.map((n) => (
                  <button key={n} type="button" className={`chip ${Math.min(qty, remainingU) === n ? 'active' : ''}`}
                    onClick={() => setQty(Math.min(n, remainingU))} disabled={n > remainingU}>
                    {n}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {path === 'B' && (
        <div style={{ marginTop: 16 }}>
          <p className="card-note" style={{ margin: '0 0 12px', fontStyle: 'normal', fontFamily: 'var(--font-body)', color: 'var(--muted)' }}>
            Save yourself the shopping and delivery! Chip in any amount —
            we’ll order it in time. 💝
          </p>

          <div style={{ display: 'flex', gap: 14, alignItems: 'stretch', flexWrap: 'wrap' }}>
            <div style={{ width: 128, height: 128, borderRadius: 12, background: '#fff', border: '2px dashed var(--line)', display: 'grid', placeItems: 'center', position: 'relative', overflow: 'hidden' }} aria-hidden="true">
              <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 40%, var(--gold-mist), transparent 70%)', opacity: 0.9 }} />
              <span style={{ fontSize: '2.2rem', position: 'relative' }}>🍼</span>
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <span className="field-label" style={{ marginTop: 0 }}>PayNow</span>
              <p style={{ fontSize: '0.8rem', color: 'var(--muted)', margin: '0 0 6px' }}>Use the UEN below to send your contribution.</p>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <code style={{ background: 'var(--forest-mist)', border: '1px solid var(--line)', borderRadius: 8, padding: '6px 10px', fontFamily: 'monospace', fontSize: '0.9rem', color: 'var(--forest)' }}>
                  {config.paynowUEN || 'PAYNOW_UEN_PLACEHOLDER'}
                </code>
                <button type="button" className="admin-actions-btn" onClick={copyUen}
                  style={{ border: '1.5px solid var(--line)', borderRadius: 8, background: '#fff', padding: '6px 10px', fontWeight: 700, fontSize: '0.8rem', color: copied ? 'var(--forest)' : 'var(--ink)' }}>
                  {copied ? '✓ Copied!' : '📋 Copy UEN'}
                </button>
              </div>
            </div>
          </div>

          <span className="field-label">Amount you’re sending</span>
          <input type="number" className="input" min="1" step="0.01" placeholder="e.g. 25" value={cashAmount}
            onChange={(e) => setCashAmount(e.target.value)} />

          <p style={{ fontSize: '0.78rem', color: 'var(--muted)', margin: '8px 0 0', fontStyle: 'italic' }}>
            ⏳ Contributions show as “pending verification” until we confirm receipt — thank you! 💛
          </p>
        </div>
      )}

      <span className="field-label">Optional — pick a guess for The Gender Reveal Tree 🌟</span>
      <div className="vote-row" style={{ marginTop: 8 }}>
        <button type="button" className={`vote-btn boy ${teamVote === 'boy' ? 'active-boy' : ''}`}
          onClick={() => setTeamVote(teamVote === 'boy' ? null : 'boy')}>Team Boy 💙</button>
        <button type="button" className={`vote-btn girl ${teamVote === 'girl' ? 'active-girl' : ''}`}
          onClick={() => setTeamVote(teamVote === 'girl' ? null : 'girl')}>Team Girl 💗</button>
      </div>

      {error && <div className="error-note">{error}</div>}
      {busy ? (
        <p style={{ textAlign: 'center', color: 'var(--muted)', fontStyle: 'italic' }}>Sending it over… 💛</p>
      ) : (
        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={submit}>
            {path === 'A' ? 'Gift This 🎁' : "I’ve Sent via PayNow! 💝"}
          </button>
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      )}
    </Modal>
  );
}