import { useState } from 'react';
import { isFull } from '../lib/helpers.js';

const FALLBACK_EMOJI = ['🧸', '🍼', '🎁', '👶', '🐣', '🍭'];

export default function WishCard({ item, claimed, onGift }) {
  const [imgOk, setImgOk] = useState(true);
  const full = isFull(item) || claimed;
  const fallbackEmoji = FALLBACK_EMOJI[(item.id.charCodeAt(item.id.length - 1) || 0) % FALLBACK_EMOJI.length];

  return (
    <article className={`gift-card ${full ? 'locked' : ''} ${item.wildcard ? 'wildcard' : ''}`}>
      {full && <span className="sleigh-full-badge">Claimed ✅</span>}
      <div className="card-media">
        {item.image && imgOk ? (
          <img
            src={item.image}
            alt={item.title}
            loading="lazy"
            onError={() => setImgOk(false)}
          />
        ) : (
          <span className="media-fallback" aria-hidden="true">{item.wildcard ? '🎁' : fallbackEmoji}</span>
        )}
      </div>
      <div className="card-body">
        <h3 className="card-title">{item.title}</h3>
        {item.note && <p className="card-note">“{item.note}”</p>}
        {item.wildcard && (
          <p className="card-note">A surprise — chip in any amount, or pick a gift yourself!</p>
        )}
        <button
          className="btn-gift"
          disabled={full}
          onClick={() => onGift(item)}
          aria-label={full ? `${item.title} is already claimed` : `Gift ${item.title}`}
        >
          {full ? 'Claimed ✅' : item.wildcard ? 'Pick Me! ✨' : 'Gift This 🎁'}
        </button>
      </div>
    </article>
  );
}