export default function ProgressBar({ percent = 0 }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className="progress" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100}>
      <div style={{ width: `${clamped}%` }} />
    </div>
  );
}
