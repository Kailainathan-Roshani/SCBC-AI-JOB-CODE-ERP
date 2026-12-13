import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Database, Search } from 'lucide-react';

export default function DataTable({
  columns,
  data = [],
  loading = false,
  searchTerm = '',
  onSearchChange,
  searchPlaceholder = 'Search records...',
  filters = [],
  pageSize = 8,
  emptyTitle = 'No Records Found',
  emptyDescription = 'Submit the form above to add your first record to Cloud Firestore.',
  rowKey = (row) => row.docId || row.id,
}) {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(data.length / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, data.length]);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, currentPage, pageSize]);

  const startIndex = data.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, data.length);

  return (
    <div>
      <div className="table-toolbar">
        <div className="toolbar-left">
          {onSearchChange && (
            <div className="toolbar-search">
              <Search size={15} />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
              />
            </div>
          )}

          {filters.map((filter) => (
            <select
              key={filter.key}
              value={filter.value}
              onChange={(e) => filter.onChange(e.target.value)}
              className="toolbar-filter"
              aria-label={filter.label}
            >
              <option value="">All {filter.label}</option>
              {filter.options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ))}
        </div>

        <div className="toolbar-meta">
          <span>
            {loading ? 'Syncing Firestore...' : `${data.length} record${data.length === 1 ? '' : 's'}`}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Database size={24} />
          </div>
          <h4>Loading Records from Cloud Firestore</h4>
          <p>Retrieving real-time financial ledger entries...</p>
        </div>
      ) : data.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Database size={24} />
          </div>
          <h4>{emptyTitle}</h4>
          <p>{emptyDescription}</p>
        </div>
      ) : (
        <>
          <div className="table-scroll">
            <table className="corp-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col.key} style={col.align ? { textAlign: col.align } : undefined}>
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginatedRows.map((row) => (
                  <tr key={rowKey(row)}>
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={col.cellClassName || ''}
                        style={col.align ? { textAlign: col.align } : undefined}
                      >
                        {col.render ? col.render(row) : row[col.key] ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination-bar">
            <span>
              Showing {startIndex}–{endIndex} of {data.length} records
            </span>

            <div className="pagination-controls">
              <button
                type="button"
                className="page-btn"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Previous Page"
              >
                <ChevronLeft size={15} />
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                .filter(
                  (page) =>
                    page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1
                )
                .map((page, idx, arr) => {
                  const prevPage = arr[idx - 1];
                  const showEllipsis = prevPage && page - prevPage > 1;
                  return (
                    <span key={page} style={{ display: 'inline-flex', gap: '6px' }}>
                      {showEllipsis && <span style={{ padding: '6px 4px' }}>…</span>}
                      <button
                        type="button"
                        className={`page-btn ${page === currentPage ? 'active' : ''}`}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </button>
                    </span>
                  );
                })}

              <button
                type="button"
                className="page-btn"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next Page"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
