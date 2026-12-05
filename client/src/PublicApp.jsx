import { useState, useEffect, useRef } from 'react';
import { publicApi } from './api.js';
import WishCard from './components/WishCard.jsx';
import WishingTree from './components/WishingTree.jsx';
import GiftModal from './components/GiftModal.jsx';
import Snowfall from './components/Snowfall.jsx';
import Ticker from './components/Ticker.jsx';
import { isFull } from './lib/helpers.js';

const SNOW_KEY = 'baby-registry-snow';

export default function PublicApp() {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [giftItem, setGiftItem] = useState(null);
  const [toast, setToast] = useState(null);
  const [snowOn, setSnowOn] = useState(true);
  const snowLoaded = useRef(false);

  useEffect(() => {
    publicApi.state()
      .then(setData)
      .catch((err) => setLoadError(err.message));
  }, []);

  // Snow toggle: user preference (localStorage) wins; otherwise follow server default.
  useEffect(() => {
    if (!data || snowLoaded.current) return;
    snowLoaded.current = true;
    let stored = null;
    try { stored = localStorage.getItem(SNOW_KEY); } catch { /* ignore */ }
    if (stored === '1' || stored === '0') setSnowOn(stored === '1');
    else setSnowOn(!!data.config.snowfallDefault);
  }, [data]);

  const toggleSnow = () => {
    setSnowOn((prev) => {
      const next = !prev;
      try { localStorage.setItem(SNOW_KEY, next ? '1' : '0'); } catch { /* ignore */ }
      return next;
    });
  };

  const showToast = (text, ms = 4500) => {
    setToast(text);
    setTimeout(() => setToast((t) => (t === text ? null : t)), ms);
  };

  const submitGift = async (payload) => {
    await publicApi.claim(payload);
    setData(await publicApi.state());
    const isCash = payload.path === 'B';
    showToast(isCash
      ? '💝 Thank you! Your contribution is in the queue for verification.'
      : '🎁 Thank you — that gift is claimed and can’t wait to be unboxed!');
  };

  if (loadError) {
    return (
      <main style={{ textAlign: 'center', padding: '120px 20px' }}>
        <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', color: 'var(--forest)' }}>Something went wrong while loading…</p>
        <p className="card-note">{loadError}</p>
        <button className="btn-gift" onClick={() => window.location.reload()}>Try Again 🔄</button>
      </main>
    );
  }

  if (!data) {
    return (
      <main style={{ textAlign: 'center', padding: '160px 20px' }}>
        <p style={{ fontSize: '3rem' }} aria-hidden="true">🍼</p>
        <p className="card-note">Loading the wishlist…</p>
      </main>
    );
  }

  const { config, progress, items, wishTree, events } = data;
  const wildcards = items.filter((i) => i.wildcard);
  const rest = items.filter((i) => !i.wildcard);
  const available = rest.filter((i) => !isFull(i));
  const claimed = rest.filter((i) => isFull(i));

  return (
    <>
      <Snowfall enabled={snowOn} />

      <header className="site-header">
        <div className="header-inner">
          <a href="/" className="brand" style={{ textDecoration: 'none', color: 'inherit' }}>
            <span className="tree-emoji" aria-hidden="true">👶</span>
            Santa’s Little Helper
          </a>
          <span className="header-spacer" />
          <button type="button" className={`snow-toggle ${snowOn ? 'on' : ''}`} onClick={toggleSnow} aria-pressed={snowOn}>
            <span className="dot" aria-hidden="true" /> Snowfall {snowOn ? 'ON ❄️' : 'OFF'}
          </button>
        </div>
      </header>

      <Ticker events={events} />

      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="wrap">
          <p className="hero-kicker">A Baby Shower &amp; Gender Reveal 🧸</p>
          <h1>{config.eventName}</h1>
          <p className="hero-sub">{config.subline}</p>

          <div className="event-card">
            <span>📍 {config.location || 'Location to be announced'}</span>
          </div>

          <p className="gentle-note">“Your presence is the greatest present — gifts are completely optional!”</p>
        </div>
      </section>

      {/* ---------- Gender Reveal Tree (results display — fed by gift-time guesses) ---------- */}
      <WishingTree entries={wishTree.wishes} votes={wishTree.votes} />

      {/* ---------- Overall progress (percent only — no prices shown) ---------- */}
      <section className="progress-section" aria-label="Registry progress">
        <div className="wrap">
          <h2 className="progress-headline">🧸 {progress.percent}% of the little one’s wishes are on their way! 💛</h2>
          <div className="candy-track">
            <div className="candy-fill" style={{ width: `${Math.min(100, progress.percent)}%` }} />
          </div>
          <p className="progress-sub">{claimed.length} gift{claimed.length === 1 ? '' : 's'} have found little hands 🏡</p>
        </div>
      </section>

      {/* ---------- Wishlist ---------- */}
      <section className="wishlist-section">
        <div className="wrap">
          <h2 className="grid-headline">🧸 Baby’s Wishlist</h2>

          <div id="wishlist-grid" className="grid">
            {wildcards.map((item) => (
              <WishCard key={item.id} item={item} claimed={false} onGift={setGiftItem} />
            ))}
            {available.length ? available.map((item) => (
              <WishCard key={item.id} item={item} claimed={false} onGift={setGiftItem} />
            )) : (wildcards.length === 0 && !rest.length && (
              <p className="empty-note">Everything is all wrapped up — thank you so much! 💛</p>
            ))}
          </div>

          {claimed.length > 0 && (
            <div className="sleigh-full-section">
              <h2 className="sleigh-full-headline">🎁 All Wrapped Up! Thank you all! 💛</h2>
              <p className="card-note" style={{ margin: '0 0 14px' }}>These gifts have found little hands.</p>
              <div className="grid">
                {claimed.map((item) => (
                  <WishCard key={item.id} item={item} claimed onGift={() => showToast('This one is already claimed! 🎉')} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <footer className="site-footer">
        <div className="wrap">
          {config.contact && (
            <p style={{ margin: '0 0 6px' }}>Questions? Reach out to us at{' '}
              <a href={`mailto:${config.contact}`} style={{ color: 'var(--gold-deep)', fontWeight: 700 }}>{config.contact}</a>
            </p>
          )}
          <p>Made with <span className="heart" aria-hidden="true">❤️</span> for the little one on the way 💛</p>
          <p><a href="/admin" className="admin-link">Registry Admin 🔒</a></p>
        </div>
      </footer>

      {giftItem && <GiftModal item={giftItem} config={config} onClose={() => setGiftItem(null)} onSubmitted={submitGift} />}

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}