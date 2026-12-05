export default function Modal({ title, sub, onClose, children }) {
  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-card">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        {title && <h2 className="modal-title">{title}</h2>}
        {sub && <p className="modal-sub">{sub}</p>}
        {children}
      </div>
    </div>
  );
}
