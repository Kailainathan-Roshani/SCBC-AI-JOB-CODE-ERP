export function DetailSection({ title, children }) {
  return (
    <div className="card mb-3">
      <div className="card-header">
        <strong>{title}</strong>
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}

export function DetailRow({ label, value }) {
  return (
    <div className="row mb-2">
      <div className="col-sm-4 text-muted">{label}</div>
      <div className="col-sm-8">{value ?? '-'}</div>
    </div>
  );
}
