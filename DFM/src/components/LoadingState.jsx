export default function LoadingState({ message = 'Loading DFM data...' }) {
  return (
    <div className="d-flex align-items-center justify-content-center py-5 text-secondary gap-2">
      <div className="spinner-border spinner-border-sm text-warning" role="status">
        <span className="visually-hidden">Loading</span>
      </div>
      <span className="small">{message}</span>
    </div>
  );
}
