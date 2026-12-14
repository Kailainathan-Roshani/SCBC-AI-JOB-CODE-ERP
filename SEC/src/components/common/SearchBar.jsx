import { Search, X } from 'lucide-react';
import './SearchBar.css';

export function SearchBar({ value, onChange, placeholder = 'Search records...' }) {
  return (
    <div className="search-bar">
      <Search size={16} className="search-bar__icon" aria-hidden="true" />
      <input
        type="text"
        className="search-bar__input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      {value && (
        <button
          type="button"
          className="search-bar__clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}
