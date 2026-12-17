const STATUS_STYLES = {
  draft: { className: "badge muted", label: "Draft" },
  submitted: { className: "badge cyan", label: "Submitted" },
  "pending review": { className: "badge warn", label: "Pending Review" },
  pending: { className: "badge warn", label: "Pending Review" },
  approved: { className: "badge ok", label: "Approved" },
};

export default function Form13StatusBadge({ status }) {
  const key = (status || "Draft").trim().toLowerCase();
  const config = STATUS_STYLES[key] || {
    className: "badge muted",
    label: status || "Draft",
  };
  return <span className={config.className}>{config.label}</span>;
}
