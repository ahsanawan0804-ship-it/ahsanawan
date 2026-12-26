// Small reusable pieces shared by many pages.

// Coloured badge for any order / delivery / booking / payment status.
export function StatusBadge({ status }) {
  let cls = '';
  if (['Delivered', 'Approved', 'Completed', 'Available'].includes(status)) cls = 'green';
  else if (['Cancelled', 'Rejected', 'Unavailable'].includes(status)) cls = 'red';
  else if (['Pending', 'Waiting'].includes(status)) cls = 'amber';
  else if (['Confirmed', 'Preparing', 'Assigned', 'Picked Up'].includes(status)) cls = 'blue';
  else if (['Ready', 'Out for Delivery'].includes(status)) cls = 'gold';
  else if ((status || '').startsWith('Paid')) cls = 'green';
  else if ((status || '').startsWith('Pending')) cls = 'amber';

  return <span className={`badge ${cls}`} data-status={status}>{status}</span>;
}

export function Loader({ text = 'Loading...' }) {
  return <div className="page-loader">{text}</div>;
}

export function EmptyState({ title, text, children }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

// Simple popup dialog. Clicking the dark background or the × closes it.
export function Modal({ title, onClose, children }) {
  return (
    <div className="modal-back" onClick={onClose} role="presentation">
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close dialog">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Message box used for errors and success notes inside forms.
export function Notice({ type = 'error', children }) {
  if (!children) return null;
  return <div className={type === 'success' ? 'form-success' : 'form-error'}>{children}</div>;
}
