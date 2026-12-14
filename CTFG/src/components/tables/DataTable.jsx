import { useState, useMemo } from 'react';
import {
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Eye,
  Pencil,
  Trash2,
  Loader2,
} from 'lucide-react';
import EmptyState from '../common/EmptyState';

export default function DataTable({
  data = [],
  columns = [],
  loading = false,
  searchPlaceholder = 'Search records...',
  searchKeys = [],
  filters = [],
  onView,
  onEdit,
  onDelete,
  renderRowActions,
  emptyTitle = 'No Records Available',
  emptyDescription = 'Add a new record to populate this management table.',
  emptyActionLabel,
  onEmptyAction,
  emptyIcon,
  toolbarExtra,
  defaultSortKey = '',
  defaultSortDir = 'desc',
  pageSize = 10,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterValues, setFilterValues] = useState({});
  const [sortKey, setSortKey] = useState(defaultSortKey);
  const [sortDir, setSortDir] = useState(defaultSortDir);
  const [page, setPage] = useState(1);

  const handleSort = (key) => {
    if (!key) return;
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const filteredAndSorted = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    let rows = data.filter((row) => {
      if (query) {
        const keys = searchKeys.length ? searchKeys : Object.keys(row);
        const matchesSearch = keys.some((k) => {
          const val = row[k];
          if (val === null || val === undefined) return false;
          return String(val).toLowerCase().includes(query);
        });
        if (!matchesSearch) return false;
      }

      for (const f of filters) {
        const activeVal = filterValues[f.key];
        if (activeVal && activeVal !== 'ALL') {
          if (f.match) {
            if (!f.match(row, activeVal)) return false;
          } else if (String(row[f.key] ?? '') !== activeVal) {
            return false;
          }
        }
      }
      return true;
    });

    if (sortKey) {
      rows = [...rows].sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        const aTime = typeof av?.toMillis === 'function' ? av.toMillis() : av;
        const bTime = typeof bv?.toMillis === 'function' ? bv.toMillis() : bv;
        if (aTime === undefined || aTime === null) return 1;
        if (bTime === undefined || bTime === null) return -1;
        if (typeof aTime === 'number' && typeof bTime === 'number') {
          return sortDir === 'asc' ? aTime - bTime : bTime - aTime;
        }
        return sortDir === 'asc'
          ? String(aTime).localeCompare(String(bTime))
          : String(bTime).localeCompare(String(aTime));
      });
    }

    return rows;
  }, [data, searchTerm, searchKeys, filters, filterValues, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredAndSorted.slice(start, start + pageSize);
  }, [filteredAndSorted, safePage, pageSize]);

  const hasActions = Boolean(onView || onEdit || onDelete || renderRowActions);

  return (
    <div className="glass ctfg-table-card">
      <div className="ctfg-toolbar">
        <div className="row" style={{ flex: 1, minWidth: 240 }}>
          <div className="ctfg-search-wrap">
            <Search size={15} className="ctfg-search-icon" />
            <input
              type="text"
              className="input ctfg-search-input"
              placeholder={searchPlaceholder}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {filters.map((f) => (
            <select
              key={f.key}
              className="input"
              style={{ width: 'auto', minWidth: 160 }}
              value={filterValues[f.key] || 'ALL'}
              onChange={(e) => {
                setFilterValues((prev) => ({ ...prev, [f.key]: e.target.value }));
                setPage(1);
              }}
              aria-label={f.label}
            >
              <option value="ALL">All {f.label}</option>
              {f.options.map((opt) => {
                const val = typeof opt === 'string' ? opt : opt.value;
                const lbl = typeof opt === 'string' ? opt : opt.label;
                return (
                  <option key={val} value={val}>
                    {lbl}
                  </option>
                );
              })}
            </select>
          ))}
        </div>

        {toolbarExtra && <div className="row">{toolbarExtra}</div>}
      </div>

      {loading ? (
        <div className="ctfg-empty">
          <Loader2 size={28} className="spin" color="#22D3EE" />
          <small>Synchronizing real-time Firestore records...</small>
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          icon={emptyIcon}
          title={data.length === 0 ? emptyTitle : 'No Matching Records'}
          description={
            data.length === 0
              ? emptyDescription
              : 'Try adjusting your search keywords or active filter criteria.'
          }
          actionLabel={data.length === 0 ? emptyActionLabel : undefined}
          onAction={data.length === 0 ? onEmptyAction : undefined}
        />
      ) : (
        <>
          <div className="table-wrap">
            <table className="ctfg-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={col.sortable ? 'sortable' : ''}
                      onClick={() => col.sortable && handleSort(col.sortKey || col.key)}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span>{col.header}</span>
                        {col.sortable &&
                          (sortKey === (col.sortKey || col.key) ? (
                            sortDir === 'asc' ? (
                              <ArrowUp size={13} color="#22D3EE" />
                            ) : (
                              <ArrowDown size={13} color="#22D3EE" />
                            )
                          ) : (
                            <ArrowUpDown size={12} style={{ opacity: 0.45 }} />
                          ))}
                      </span>
                    </th>
                  ))}
                  {hasActions && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {paginatedRows.map((row) => (
                  <tr key={row.id}>
                    {columns.map((col) => (
                      <td key={col.key}>{col.render ? col.render(row) : (row[col.key] ?? '—')}</td>
                    ))}
                    {hasActions && (
                      <td>
                        <div className="ctfg-actions-cell">
                          {renderRowActions && renderRowActions(row)}
                          {onView && (
                            <button
                              type="button"
                              className="ctfg-icon-action"
                              title="View Details"
                              onClick={() => onView(row)}
                            >
                              <Eye size={14} />
                            </button>
                          )}
                          {onEdit && (
                            <button
                              type="button"
                              className="ctfg-icon-action gold"
                              title="Edit Record"
                              onClick={() => onEdit(row)}
                            >
                              <Pencil size={14} />
                            </button>
                          )}
                          {onDelete && (
                            <button
                              type="button"
                              className="ctfg-icon-action bad"
                              title="Delete Record"
                              onClick={() => onDelete(row)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ctfg-table-footer">
            <span>
              Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredAndSorted.length)} of{' '}
              {filteredAndSorted.length} record{filteredAndSorted.length === 1 ? '' : 's'}
            </span>
            <div className="pager" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="ctfg-page-btn"
                disabled={safePage <= 1}
                onClick={() => setPage(safePage - 1)}
              >
                Prev
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                .map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`ctfg-page-btn ${p === safePage ? 'active' : ''}`}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                ))}
              <button
                type="button"
                className="ctfg-page-btn"
                disabled={safePage >= totalPages}
                onClick={() => setPage(safePage + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

