/**
 * ============================================
 * ESTUDIANTES LIST - Listado de estudiantes
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { estudiantesApi } from '../../../api';
import Table from '../../common/Table';
import Button from '../../common/Button';
import Modal from '../../common/Modal';
import EstudianteForm from './EstudianteForm';
import toast from 'react-hot-toast';

const EstudiantesList = () => {
  const navigate = useNavigate();
  const [estudiantes, setEstudiantes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedEstudiante, setSelectedEstudiante] = useState(null);

  const loadEstudiantes = async () => {
    try {
      setLoading(true);
      const response = await estudiantesApi.getAll({ search: searchTerm });
      setEstudiantes(response.data || []);
    } catch (error) {
      toast.error('Error al cargar estudiantes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEstudiantes();
  }, [searchTerm]);

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de eliminar este estudiante?')) {
      try {
        await estudiantesApi.delete(id);
        toast.success('Estudiante eliminado exitosamente');
        loadEstudiantes();
      } catch (error) {
        toast.error('Error al eliminar estudiante');
      }
    }
  };

  const columns = [
    { key: 'codigo', label: 'Código' },
    { key: 'nombres', label: 'Nombres' },
    { key: 'apellidos', label: 'Apellidos' },
    { 
      key: 'grado_nombre', 
      label: 'Grado',
      render: (value) => value || 'Sin asignar'
    },
    {
      key: 'estado',
      label: 'Estado',
      render: (value) => (
        <span className={`badge ${value === 'ACTIVO' ? 'badge-success' : 'badge-danger'}`}>
          {value || 'ACTIVO'}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (_, row) => (
        <div className="actions">
          <Button 
            variant="secondary" 
            size="sm"
            onClick={() => navigate(`/admin/estudiantes/${row.id}`)}
            aria-label="Ver detalles del estudiante"
          >
            👁️
          </Button>
          <Button 
            variant="primary" 
            size="sm"
            onClick={() => {
              setSelectedEstudiante(row);
              setShowModal(true);
            }}
            aria-label="Editar estudiante"
          >
            ✏️
          </Button>
          <Button 
            variant="danger" 
            size="sm"
            onClick={() => handleDelete(row.id)}
            aria-label="Eliminar estudiante"
          >
            🗑️
          </Button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Estudiantes</h1>
          <p className="page-subtitle">Gestión de estudiantes</p>
        </div>
        <div className="page-actions">
          <div className="search-input" style={{ position: 'relative' }}>
            <span className="search-icon" aria-hidden="true">🔍</span>
            <label htmlFor="search-estudiantes" className="sr-only">Buscar estudiantes</label>
            <input
              id="search-estudiantes"
              type="text"
              placeholder="Buscar estudiante..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-field"
              aria-label="Buscar estudiantes"
            />
          </div>
          <Button 
            variant="primary"
            onClick={() => {
              setSelectedEstudiante(null);
              setShowModal(true);
            }}
          >
            ➕ Nuevo Estudiante
          </Button>
        </div>
      </div>

      <Table
        columns={columns}
        data={estudiantes}
        loading={loading}
        emptyMessage="No hay estudiantes registrados"
        caption="Listado de estudiantes"
      />

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={selectedEstudiante ? 'Editar Estudiante' : 'Nuevo Estudiante'}
        size="lg"
      >
        <EstudianteForm
          initialData={selectedEstudiante}
          onSuccess={() => {
            setShowModal(false);
            loadEstudiantes();
          }}
          onCancel={() => setShowModal(false)}
        />
      </Modal>

      <style>{`
        .search-field {
          padding: var(--spacing-2) var(--spacing-3) var(--spacing-2) 36px;
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          font-size: var(--text-sm);
          width: 250px;
          background: var(--bg-input);
          color: var(--text-primary);
          min-height: 44px;
        }
        .search-field:focus {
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
        .search-input {
          position: relative;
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
        @media (max-width: 768px) {
          .page-actions {
            flex-direction: column;
            align-items: stretch;
          }
          .search-field {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
};

export default EstudiantesList;