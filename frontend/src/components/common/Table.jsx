/**
 * ============================================
 * TABLE · Componente de tabla accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Estilos centralizados en `base.css` (clases .table-*, .page-btn)
 * y `components/Table.css` (refinamientos visuales).
 * ============================================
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
    <div className={`table-wrapper ${className}`.trim()} {...props}>
      <div className="table-container" role="table" aria-label={caption || 'Tabla de datos'}>
        <table className="table">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  style={{ width: column.width, textAlign: column.align || 'left' }}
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
                      style={{ textAlign: column.align || 'left' }}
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
            Mostrando {pagination.from || 1} – {pagination.to || data?.length || 0} de {pagination.total || data?.length || 0}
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
                className={`page-btn ${p === pagination.page ? 'active' : ''}`.trim()}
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
    </div>
  );
};

export default Table;
