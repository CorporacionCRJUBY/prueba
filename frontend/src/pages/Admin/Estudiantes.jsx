/**
 * ============================================
 * ADMIN ESTUDIANTES - Gestión de estudiantes
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { estudiantesApi } from '../../api';
import toast from 'react-hot-toast';

const AdminEstudiantes = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [estudiantes, setEstudiantes] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ search: '' });
  
  const [selectedEstudiante, setSelectedEstudiante] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    loadEstudiantes();
  }, [pagination.page, filters.search]);

  const loadEstudiantes = async () => {
    try {
      setLoading(true);
      const response = await estudiantesApi.getAll({
        page: pagination.page,
        limit: pagination.limit,
        search: filters.search
      });

      setEstudiantes(response.data || []);
      setPagination(response.pagination || { page: 1, limit: 10, total: 0, pages: 0 });
    } catch (error) {
      console.error('Error loading estudiantes:', error);
      toast.error('Error al cargar estudiantes');
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (id) => {
    try {
      setLoadingDetail(true);
      const response = await estudiantesApi.getById(id);
      
      if (response && response.data) {
        setSelectedEstudiante(response.data);
        setShowModal(true);
        toast.success('Estudiante cargado correctamente');
      } else {
        toast.error('No se encontraron datos del estudiante');
      }
    } catch (error) {
      console.error('Error al obtener estudiante:', error);
      const errorMsg = error.response?.data?.message || 'Error al cargar los datos del estudiante';
      toast.error(errorMsg);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Estás seguro de eliminar este estudiante?')) {return;}

    try {
      await estudiantesApi.delete(id);
      toast.success('Estudiante eliminado');
      loadEstudiantes();
    } catch (error) {
      toast.error('Error al eliminar');
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Estudiantes
            <small>Gestión de estudiantes del colegio</small>
          </h1>
        </div>
        <div className="page-actions">
          <button 
            className="btn btn-primary" 
            onClick={() => navigate('/admin/estudiantes/nuevo')}
            aria-label="Crear nuevo estudiante"
          >
            ➕ Nuevo Estudiante
          </button>
        </div>
      </div>

      <div className="table-wrapper">
        <div className="table-toolbar">
          <div className="toolbar-left">
            <div className="search-input">
              <span className="search-icon" aria-hidden="true">🔍</span>
              <label htmlFor="search-estudiantes" className="sr-only">Buscar estudiantes</label>
              <input
                id="search-estudiantes"
                type="text"
                placeholder="Buscar estudiante..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                aria-label="Buscar estudiantes por nombre, código o documento"
              />
            </div>
          </div>
          <div className="toolbar-right">
            <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              Total: {pagination.total} estudiantes
            </span>
          </div>
        </div>

        <div className="table-container">
          <table className="table" role="table" aria-label="Lista de estudiantes">
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Nombres</th>
                <th scope="col">Documento</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="text-center">Cargando...</td>
                </tr>
              ) : estudiantes.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center">No hay estudiantes registrados</td>
                </tr>
              ) : (
                estudiantes.map((est) => (
                  <tr key={est.id}>
                    <td><strong>{est.codigo}</strong></td>
                    <td>{est.nombres} {est.apellidos}</td>
                    <td>{est.numero_documento}</td>
                    <td>
                      <span className={`badge ${est.estado === 'ACTIVO' ? 'badge-success' : 'badge-danger'}`}>
                        {est.estado}
                      </span>
                    </td>
                    <td>
                      <div className="cell-actions">
                        <button 
                          className="btn btn-sm btn-primary"
                          onClick={() => handleView(est.id)}
                          aria-label={`Ver detalles de ${est.nombres} ${est.apellidos}`}
                        >
                          👁️
                        </button>
                        <button 
                          className="btn btn-sm btn-secondary"
                          onClick={() => navigate(`/admin/estudiantes/${est.id}/expediente`)}
                          aria-label={`Ver expediente de ${est.nombres} ${est.apellidos}`}
                        >
                          🩺
                        </button>
                        <button 
                          className="btn btn-sm btn-secondary"
                          onClick={() => navigate(`/admin/estudiantes/${est.id}/editar`)}
                          aria-label={`Editar ${est.nombres} ${est.apellidos}`}
                        >
                          ✏️
                        </button>
                        <button 
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(est.id)}
                          aria-label={`Eliminar ${est.nombres} ${est.apellidos}`}
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="table-pagination">
          <div className="pagination-info">
            Mostrando {estudiantes.length} de {pagination.total} registros
          </div>
          <div className="pagination-controls">
            <button 
              className="page-btn"
              disabled={pagination.page <= 1}
              onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
              aria-label="Página anterior"
            >
              ◀
            </button>
            <span className="page-btn active" aria-current="page">{pagination.page}</span>
            <button 
              className="page-btn"
              disabled={pagination.page >= pagination.pages}
              onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
              aria-label="Página siguiente"
            >
              ▶
            </button>
          </div>
        </div>
      </div>

      {showModal && selectedEstudiante && (
        <div 
          className="modal-overlay" 
          onClick={() => setShowModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-estudiante-title"
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 id="modal-estudiante-title">👁️ Detalles del Estudiante</h3>
              <button 
                className="modal-close" 
                onClick={() => setShowModal(false)}
                aria-label="Cerrar modal"
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              {loadingDetail ? (
                <div className="text-center">Cargando...</div>
              ) : (
                <div className="estudiante-detail-grid">
                  <div><strong>Código:</strong> {selectedEstudiante.codigo}</div>
                  <div><strong>Nombres:</strong> {selectedEstudiante.nombres}</div>
                  <div><strong>Apellidos:</strong> {selectedEstudiante.apellidos}</div>
                  <div><strong>Fecha Nacimiento:</strong> {selectedEstudiante.fecha_nacimiento}</div>
                  <div><strong>Género:</strong> {selectedEstudiante.genero === 'M' ? 'Masculino' : 'Femenino'}</div>
                  <div><strong>Tipo Documento:</strong> {selectedEstudiante.tipo_documento}</div>
                  <div><strong>Número Documento:</strong> {selectedEstudiante.numero_documento}</div>
                  <div><strong>Estado:</strong> {selectedEstudiante.estado}</div>
                  <div><strong>Email:</strong> {selectedEstudiante.email || '-'}</div>
                  <div><strong>Teléfono:</strong> {selectedEstudiante.telefono || '-'}</div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <strong>Dirección:</strong> {selectedEstudiante.direccion || '-'}
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <strong>Grado:</strong> {selectedEstudiante.grado_nombre || 'No asignado'}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowModal(false);
                  navigate(`/admin/estudiantes/${selectedEstudiante.id}/expediente`);
                }}
                aria-label="Ver expediente completo"
              >
                🩺 Ver expediente
              </button>
              <button 
                className="btn btn-primary" 
                onClick={() => {
                  setShowModal(false);
                  navigate(`/admin/estudiantes/${selectedEstudiante.id}/editar`);
                }}
                aria-label="Editar estudiante"
              >
                ✏️ Editar
              </button>
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowModal(false)}
                aria-label="Cerrar modal"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .fade-in {
          animation: fadeIn 0.3s ease;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .fade-in {
            animation: none;
          }
        }
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: var(--spacing-6);
          flex-wrap: wrap;
          gap: var(--spacing-4);
        }
        .page-title {
          font-size: var(--text-2xl);
          font-weight: var(--font-weight-bold);
          color: var(--text-primary);
          margin: 0;
        }
        .page-title small {
          display: block;
          font-size: var(--text-sm);
          font-weight: var(--font-weight-normal);
          color: var(--text-secondary);
          margin-top: var(--spacing-1);
        }
        .page-actions {
          display: flex;
          gap: var(--spacing-3);
          align-items: center;
          flex-wrap: wrap;
        }
        .table-wrapper {
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          border: 1px solid var(--border-color);
          overflow: hidden;
          box-shadow: var(--shadow-sm);
        }
        .table-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-4);
          border-bottom: 1px solid var(--border-color);
          flex-wrap: wrap;
          gap: var(--spacing-3);
        }
        .toolbar-left {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
          flex-wrap: wrap;
        }
        .toolbar-right {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
        }
        .search-input {
          position: relative;
        }
        .search-input input {
          padding: var(--spacing-2) var(--spacing-3) var(--spacing-2) 36px;
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          font-size: var(--text-sm);
          width: 250px;
          background: var(--bg-input);
          color: var(--text-primary);
          min-height: 44px;
        }
        .search-input input:focus {
          outline: none;
          border-color: var(--primary-500);
          box-shadow: 0 0 0 3px var(--primary-100);
        }
        .search-icon {
          position: absolute;
          left: var(--spacing-3);
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-secondary);
        }
        .table-container {
          overflow-x: auto;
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
          font-size: var(--text-xs);
          text-transform: uppercase;
          letter-spacing: 0.6px;
        }
        .table tbody tr {
          border-bottom: 1px solid var(--border-color);
          transition: all 0.3s ease;
        }
        .table tbody tr:last-child { border-bottom: none; }
        .table tbody tr:hover { background: var(--gray-50); }
        .table tbody td {
          padding: var(--spacing-3) var(--spacing-4);
          vertical-align: middle;
          color: var(--text-primary);
        }
        .cell-actions {
          display: flex;
          gap: var(--spacing-1);
          flex-wrap: wrap;
        }
        .text-center {
          text-align: center;
          padding: var(--spacing-6);
          color: var(--text-secondary);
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
          gap: var(--spacing-1);
          align-items: center;
        }
        .page-btn {
          padding: var(--spacing-1) var(--spacing-2);
          border: 1px solid var(--border-color);
          background: transparent;
          border-radius: var(--radius-sm);
          cursor: pointer;
          font-size: var(--text-sm);
          color: var(--text-secondary);
          min-width: 36px;
          min-height: 36px;
          transition: all 0.3s ease;
        }
        .page-btn:hover:not(:disabled) {
          background: var(--gray-100);
          border-color: var(--gray-400);
        }
        .page-btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .page-btn.active {
          background: var(--primary-500);
          color: white;
          border-color: var(--primary-500);
        }
        .page-btn:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: var(--spacing-4);
        }
        .modal-content {
          background: var(--bg-card);
          border-radius: var(--radius-xl);
          max-width: 600px;
          width: 100%;
          max-height: 90vh;
          overflow: hidden;
          box-shadow: var(--shadow-xl);
          animation: scaleIn 0.3s ease;
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-4) var(--spacing-5);
          border-bottom: 1px solid var(--border-color);
        }
        .modal-header h3 {
          margin: 0;
          font-size: var(--text-lg);
          font-weight: var(--font-weight-semibold);
          color: var(--text-primary);
        }
        .modal-close {
          background: none;
          border: none;
          font-size: var(--text-xl);
          cursor: pointer;
          color: var(--text-secondary);
          padding: var(--spacing-1);
          min-width: 44px;
          min-height: 44px;
          border-radius: var(--radius-md);
          transition: all 0.3s ease;
        }
        .modal-close:hover {
          background: var(--gray-100);
        }
        .modal-close:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .modal-body {
          padding: var(--spacing-5);
          overflow-y: auto;
          max-height: 60vh;
        }
        .estudiante-detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--spacing-3);
        }
        .modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: var(--spacing-2);
          padding: var(--spacing-3) var(--spacing-5);
          border-top: 1px solid var(--border-color);
          flex-wrap: wrap;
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
        .btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: var(--spacing-2) var(--spacing-4);
          border: none;
          border-radius: var(--radius-md);
          font-size: var(--text-sm);
          font-weight: var(--font-weight-medium);
          cursor: pointer;
          transition: all 0.3s ease;
          min-height: 44px;
          min-width: 44px;
          justify-content: center;
          font-family: var(--font-family);
        }
        .btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .btn-primary {
          background: var(--primary-500);
          color: white;
        }
        .btn-primary:hover {
          background: var(--primary-600);
        }
        .btn-secondary {
          background: var(--gray-200);
          color: var(--text-primary);
        }
        .btn-secondary:hover {
          background: var(--gray-300);
        }
        .btn-success {
          background: var(--success);
          color: white;
        }
        .btn-success:hover {
          background: var(--success-dark);
        }
        .btn-danger {
          background: var(--error);
          color: white;
        }
        .btn-danger:hover {
          background: var(--error-dark);
        }
        .btn-sm {
          padding: var(--spacing-1) var(--spacing-2);
          font-size: var(--text-xs);
          min-height: 32px;
          min-width: 32px;
        }
        .badge {
          display: inline-block;
          padding: 2px 10px;
          border-radius: var(--radius-full);
          font-size: var(--text-xs);
          font-weight: var(--font-weight-medium);
        }
        .badge-success {
          background: var(--success-light);
          color: var(--success);
        }
        .badge-danger {
          background: var(--error-light);
          color: var(--error);
        }
        .badge-warning {
          background: var(--warning-light);
          color: var(--warning);
        }
        @media (max-width: 768px) {
          .page-header {
            flex-direction: column;
            align-items: stretch;
          }
          .page-actions {
            flex-direction: column;
            align-items: stretch;
          }
          .table-toolbar {
            flex-direction: column;
            align-items: stretch;
          }
          .search-input input {
            width: 100%;
          }
          .modal-content {
            margin: var(--spacing-2);
            max-height: 95vh;
          }
          .estudiante-detail-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .table tbody tr {
            transition: none;
          }
          .page-btn {
            transition: none;
          }
          .modal-content {
            animation: none;
          }
          .fade-in {
            animation: none;
          }
        }
        @media (prefers-contrast: high) {
          .search-input input {
            border: 2px solid var(--text-primary);
          }
          .search-input input:focus {
            outline: 3px solid var(--text-primary);
            outline-offset: 2px;
          }
          .page-btn.active {
            border: 2px solid var(--text-primary);
          }
          .modal-content {
            border: 2px solid var(--text-primary);
          }
        }
      `}</style>
    </div>
  );
};

export default AdminEstudiantes;