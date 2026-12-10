export default function DynamicList({
  title,
  items = [],
  onChange,
  createItem,
  min = 1,
  error,
  disabled = false,
  addLabel = 'Add another',
  children,
}) {
  const setField = (index) => (fieldName, val) => {
    onChange(items.map((item, i) => (i === index ? { ...item, [fieldName]: val } : item)));
  };

  return (
    <div>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      {items.map((item, index) => (
        // eslint-disable-next-line react/no-array-index-key
        <div className="card mb-3" key={index}>
          <div className="card-header d-flex justify-content-between align-items-center">
            <strong>
              {title} #{index + 1}
            </strong>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              disabled={disabled || items.length <= min}
              onClick={() => onChange(items.filter((_, idx) => idx !== index))}
            >
              Remove
            </button>
          </div>
          <div className="card-body">
            <div className="row g-3">{children(item, index, setField(index))}</div>
          </div>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-outline-primary"
        disabled={disabled}
        onClick={() => onChange([...items, createItem()])}
      >
        + {addLabel}
      </button>
    </div>
  );
}
