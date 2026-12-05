import { useState } from 'react';

function ballClass(entry) {
  if (entry.vote === 'boy') return 'boy';
  if (entry.vote === 'girl') return 'girl';
  return 'gold';
}

/** Display-only results board — guesses arrive as votes attached to gift submissions. */
export default function WishingTree({ entries, votes }) {
  const [selected, setSelected] = useState(null);
  const totalVotes = (votes?.boy || 0) + (votes?.girl || 0);
  const boyPct = totalVotes ? Math.round((votes.boy / totalVotes) * 100) : 50;

  return (
    <section className="tree-section" id="wishing-tree">
      <div className="wrap">
        <h2 className="tree-headline">🌟 The Gender Reveal Tree</h2>
        <p className="tree-sub">Every guess lands here the moment a guest picks a team while gifting 💝</p>

        <div className="tally-bar" role="img" aria-label={`Team Boy ${votes?.boy || 0} votes vs Team Girl ${votes?.girl || 0}`}>
          <div className="tally-side boy" style={{ flex: `calc(${Math.max(boyPct, 8)}% - 2px)` }}>
            Team Boy 💙 <span className="count">{votes?.boy || 0}</span>
          </div>
          <div className="tally-side girl" style={{ flex: `calc(${100 - Math.max(boyPct, 8)}% - 2px)` }}>
            Team Girl 💗 <span className="count">{votes?.girl || 0}</span>
          </div>
        </div>

        {entries.length ? (
          <div className="ornament-grid">
            {entries.map((entry, i) => (
              <div className="ornament-slot" key={i}>
                <span className="string-line" aria-hidden="true" />
                <button
                  className={`ornament-ball ${ballClass(entry)}`}
                  onClick={() => setSelected(entry)}
                  aria-label={`Guess from ${entry.name || 'a little secret'}${entry.vote ? ` — Team ${entry.vote}` : ''}`}
                >
                  {entry.vote && <span className="vote-emoji">{entry.vote === 'boy' ? '💙' : '💗'}</span>}
                  <span className="name-line">{entry.name || 'A little secret'}</span>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ textAlign: 'center', color: '#A8C6B8', fontStyle: 'italic', margin: '18px 0 0' }}>
            The branches are empty… be the first to drop a guess! 💝
          </p>
        )}

        {selected && (
          <div className="ornament-detail">
            <span className="who">{selected.name || 'A little secret'}</span>
            {selected.message && <p style={{ margin: '0 0 8px', lineHeight: 1.5 }}>“{selected.message}”</p>}
            <div style={{ fontSize: '0.78rem', color: '#9FBBAE' }}>
              {selected.vote ? `Team ${selected.vote === 'boy' ? 'Boy 💙' : 'Girl 💗'}` : 'A wish for the little one'}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}