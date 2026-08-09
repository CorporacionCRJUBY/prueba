/**
 * ============================================
 * TABLE - Componente de tabla accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React from 'react';
import Button from './Button';

const Table = ({
  columns,
  data,
  loading = false,
  emptyMessage = 'No hay datos disponibles',
  onRowClick,
  actions,
  className = '',
  pagination,
  caption,
  ...props
}) => {
  const renderCell = (row, column) => {
    if (column.render) {
      return column.render(row[column.key], row);
    }
    if (column.key === 'actions' && actions) {
      return (
        <div className="cell-actions">
          {actions.map((action, index) => (
            <Button
              key={index}
              variant={action.variant || 'secondary'}
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                action.onClick(row);
              }}
              disabled={action.disabled && action.disabled(row)}
              aria-label={action.ariaLabel ? action.ariaLabel(row) : action.label}
            >
              {action.icon && <span aria-hidden="true">{action.icon}</span>}
              {action.label}
            </Button>
          ))}
        </div>
      );
    }
    return row[column.key] ?? '-';
  };

  return (
    <div className={`table-wrapper ${className}`} {...props}>
      <div className="table-container" role="table" aria-label={caption || 'Tabla de datos'}>
        <table className="table">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  style={{
                    width: column.width,
                    textAlign: column.align || 'left'
                  }}
                  scope="col"
                  aria-sort={column.sortable ? 'none' : undefined}
                >
                  {column.label}
                  {column.sortable && (
                    <span className="sort-icon" aria-hidden="true">↕</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="empty-state">
                  <div className="spinner-container">
                    <div className="spinner-sm" aria-hidden="true" />
                    <p>Cargando...</p>
                  </div>
                </td>
              </tr>
            ) : data && data.length > 0 ? (
              data.map((row, index) => (
                <tr
                  key={row.id || index}
                  className={onRowClick ? 'clickable' : ''}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  role="row"
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      style={{
                        textAlign: column.align || 'left'
                      }}
                      role="cell"
                    >
                      {renderCell(row, column)}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="empty-state">
                  <div className="empty-icon" aria-hidden="true">📭</div>
                  <div className="empty-text">{emptyMessage}</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pagination && (
        <div className="table-pagination" role="navigation" aria-label="Paginación">
          <div className="pagination-info">
            Mostrando {pagination.from || 1} - {pagination.to || data?.length || 0} de {pagination.total || data?.length || 0}
          </div>
          <div className="pagination-controls">
            <button 
              className="page-btn"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              aria-label="Página anterior"
            >
              ‹
            </button>
            {Array.from({ length: pagination.pages || 1 }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                className={`page-btn ${p === pagination.page ? 'active' : ''}`}
                onClick={() => pagination.onPageChange(p)}
                aria-current={p === pagination.page ? 'page' : undefined}
                aria-label={`Ir a página ${p}`}
              >
                {p}
              </button>
            ))}
            <button 
              className="page-btn"
              disabled={pagination.page >= (pagination.pages || 1)}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              aria-label="Página siguiente"
            >
              ›
            </button>
          </div>
        </div>
      )}
      <style>{`
        .table-wrapper {
          overflow-x: auto;
          border-radius: var(--radius-lg);
          border: 1px solid var(--border-color);
          background: var(--bg-card);
          transition: all 0.3s ease;
          box-shadow: var(--shadow-sm);
        }
        .table-wrapper:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .table-container {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
        }
        .table {
          width: 100%;
          border-collapse: collapse;
          font-size: var(--text-sm);
        }
        .table thead {
          background: var(--gray-50);
        }
        .table thead th {
          padding: var(--spacing-3) var(--spacing-4);
          text-align: left;
          font-weight: var(--font-weight-semibold);
          color: var(--text-secondary);
          border-bottom: 2px solid var(--border-color);
          white-space: nowrap;
          font-size: var(--text-xs);
          text-transform: uppercase;
          letter-spacing: 0.6px;
          position: sticky;
          top: 0;
          background: var(--gray-50);
          z-index: 1;
        }
        .table thead th .sort-icon {
          margin-left: var(--spacing-1);
          font-size: var(--text-xs);
          opacity: 0.5;
        }
        .table tbody tr {
          transition: all 0.3s ease;
          border-bottom: 1px solid var(--border-color);
        }
        .table tbody tr:last-child { border-bottom: none; }
        .table tbody tr:hover { background: var(--gray-50); }
        .table tbody tr.clickable { cursor: pointer; }
        .table tbody tr:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .table tbody td {
          padding: var(--spacing-3) var(--spacing-4);
          vertical-align: middle;
          color: var(--text-primary);
        }
        .table .cell-actions {
          display: flex;
          gap: var(--spacing-1);
          flex-wrap: wrap;
        }
        .table .empty-state {
          text-align: center;
          padding: var(--spacing-8) var(--spacing-4);
        }
        .table .empty-state .empty-icon {
          font-size: var(--text-4xl);
          margin-bottom: var(--spacing-3);
          opacity: 0.5;
        }
        .table .empty-state .empty-text {
          font-size: var(--text-lg);
          font-weight: var(--font-weight-semibold);
          color: var(--text-secondary);
        }
        .spinner-sm {
          width: 30px;
          height: 30px;
          border: 3px solid var(--border-color);
          border-top-color: var(--primary-500);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin: 0 auto;
        }
        .table-pagination {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-3) var(--spacing-4);
          border-top: 1px solid var(--border-color);
          flex-wrap: wrap;
          gap: var(--spacing-2);
        }
        .pagination-info {
          font-size: var(--text-sm);
          color: var(--text-secondary);
        }
        .pagination-controls {
          display: flex;
          align-items: center;
          gap: var(--spacing-1);
        }
        .page-btn {
          padding: var(--spacing-1) var(--spacing-2);
          border: 1px solid var(--border-color);
          background: transparent;
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all 0.3s ease;
          font-size: var(--text-sm);
          color: var(--text-secondary);
          min-width: 36px;
          min-height: 36px;
          text-align: center;
          font-weight: var(--font-weight-medium);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .page-btn:hover {
          background: var(--gray-100);
          border-color: var(--gray-400);
          color: var(--text-primary);
        }
        .page-btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .page-btn.active {
          background: var(--primary-500);
          color: white;
          border-color: var(--primary-500);
          box-shadow: var(--shadow-sm);
        }
        .page-btn:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          border: 0;
        }
        @media (prefers-reduced-motion: reduce) {
          .table tbody tr {
            transition: none;
          }
          .page-btn {
            transition: none;
          }
          .spinner-sm {
            animation: none;
          }
        }
        @media (max-width: 768px) {
          .table-pagination {
            flex-direction: column;
            align-items: center;
          }
          .table thead th,
          .table tbody td {
            padding: var(--spacing-2) var(--spacing-3);
          }
        }
        @media (prefers-contrast: high) {
          .table thead {
            border-bottom: 3px solid var(--text-primary);
          }
          .page-btn.active {
            border: 2px solid var(--text-primary);
          }
          .table tbody tr:focus-visible {
            outline: 3px solid var(--text-primary);
            outline-offset: 3px;
          }
        }
      `}</style>
    </div>
  );
};

export default Table;