import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpDown, Database } from 'lucide-react';

export function DataTable({
  columns,
  data = [],
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Add a new record or adjust your search and filter criteria.',
  pageSize = 10,
  keyField = 'id',
}) {
  const [page, setPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({ key: '', direction: 'asc' });

  const sortedData = useMemo(() => {
    if (!sortConfig.key) return data;
    const col = columns.find((c) => c.key === sortConfig.key);
    const copy = [...data];
    copy.sort((a, b) => {
      const aVal = typeof col?.sortValue === 'function' ? col.sortValue(a) : a[sortConfig.key];
      const bVal = typeof col?.sortValue === 'function' ? col.sortValue(b) : b[sortConfig.key];
      const sA = String(aVal ?? '').toLowerCase();
      const sB = String(bVal ?? '').toLowerCase();
      if (sA < sB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (sA > sB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return copy;
  }, [data, columns, sortConfig]);

  const totalPages = Math.max(1, Math.ceil((sortedData?.length || 0) / pageSize));
  const safePage = Math.min(page, totalPages);

  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, safePage, pageSize]);

  const handleSort = (col) => {
    if (!col.sortable) return;
    setSortConfig((prev) => {
      if (prev.key === col.key) {
        return { key: col.key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key: col.key, direction: 'asc' };
    });
  };

  if (loading) {
    return (
      <div className="glass loading-state">
        <div className="spinner" />
        <p style={{ margin: 0 }}>Loading live records from Cloud Firestore...</p>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="glass empty-state">
        <Database size={34} className="gold-text" style={{ margin: '0 auto 0.65rem' }} />
        <h3>{emptyTitle}</h3>
        <p style={{ margin: 0 }}>{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div className="glass-flush">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={{ width: col.width }}
                  className={col.sortable ? 'sortable' : ''}
                  onClick={() => handleSort(col)}
                >
                  <span className="row" style={{ gap: '0.35rem', flexWrap: 'nowrap' }}>
                    {col.label}
                    {col.sortable && <ArrowUpDown size={12} />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={row[keyField]}>
                {columns.map((col) => (
                  <td key={col.key}>
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="pager no-print">
          <span className="muted">
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sortedData.length)} of{' '}
            {sortedData.length}
          </span>
          <div className="row" style={{ gap: '0.45rem' }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              aria-label="Previous page"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="muted" style={{ fontWeight: 600 }}>
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              aria-label="Next page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
