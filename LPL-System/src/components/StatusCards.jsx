import { FiClipboard, FiClock, FiLoader, FiCheckCircle, FiThumbsUp, FiXCircle } from 'react-icons/fi';

export default function StatusCards({ proposals, loading }) {
  const count = (s) => proposals.filter((p) => p.status === s).length;
  const cards = [
    { label: 'Total Proposals', value: proposals.length, icon: <FiClipboard />, tone: 'gold' },
    { label: 'Pending', value: count('Pending'), icon: <FiClock />, tone: 'amber' },
    { label: 'In Progress', value: count('In Progress'), icon: <FiLoader />, tone: 'cyan' },
    { label: 'Completed', value: count('Completed'), icon: <FiCheckCircle />, tone: 'gold' },
    { label: 'Approved', value: count('Approved'), icon: <FiThumbsUp />, tone: 'green' },
    { label: 'Rejected', value: count('Rejected'), icon: <FiXCircle />, tone: 'red' },
  ];
  return (
    <div className="stats-grid six">
      {cards.map((c) => (
        <div key={c.label} className="glass stat-card reveal">
          <div className={`stat-icon ${c.tone}`}>{c.icon}</div>
          <div className="stat">
            {loading ? '–' : c.value}
            <small>{c.label}</small>
          </div>
        </div>
      ))}
    </div>
  );
}
