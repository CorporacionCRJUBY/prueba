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

    </div>
  );
};

export default AdminEstudiantes;