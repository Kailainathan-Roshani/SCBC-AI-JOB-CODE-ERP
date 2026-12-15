export default function PageHeader({ count, actions }) {
  if (typeof count !== 'number' && !actions) return null;
  return (
    <div className="ctfg-page-toolbar">
      <div className="ctfg-records-heading">
        <h2>Records</h2>
        {typeof count === 'number' && <span className="badge cyan mono">{count}</span>}
      </div>
      {actions && <div className="ctfg-records-actions">{actions}</div>}
    </div>
  );
}

