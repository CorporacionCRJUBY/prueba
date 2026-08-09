/**
 * ============================================
 * CURSOS LIST - Listado de cursos
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { cursosApi } from '../../../api';
import Table from '../../common/Table';
import Button from '../../common/Button';
import Modal from '../../common/Modal';
import CursoForm from './CursoForm';
import toast from 'react-hot-toast';

const CursosList = () => {
  const [cursos, setCursos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedCurso, setSelectedCurso] = useState(null);

  const loadCursos = async () => {
    try {
      setLoading(true);
      const response = await cursosApi.getAll({ search: searchTerm });
      setCursos(response.data || []);
    } catch (error) {
      toast.error('Error al cargar cursos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCursos();
  }, [searchTerm]);

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de eliminar este curso?')) {
      try {
        await cursosApi.delete(id);
        toast.success('Curso eliminado exitosamente');
        loadCursos();
      } catch (error) {
        toast.error('Error al eliminar curso');
      }
    }
  };

  const columns = [
    { key: 'codigo', label: 'Código' },
    { key: 'nombre', label: 'Nombre' },
    { key: 'grado_nombre', label: 'Grado' },
    { key: 'docente_nombres', label: 'Docente', render: (value, row) => 
      value ? `${value} ${row.docente_apellidos || ''}` : 'Sin asignar'
    },
    { key: 'horas_semanales', label: 'Horas/Semana' },
    {
      key: 'actions',
      label: 'Acciones',
      render: (_, row) => (
        <div className="actions">
          <Button 
            variant="primary" 
            size="sm"
            onClick={() => {
              setSelectedCurso(row);
              setShowModal(true);
            }}
            aria-label="Editar curso"
          >
            ✏️
          </Button>
          <Button 
            variant="danger" 
            size="sm"
            onClick={() => handleDelete(row.id)}
            aria-label="Eliminar curso"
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
          <h1 className="page-title">Cursos</h1>
          <p className="page-subtitle">Gestión de cursos y asignaturas</p>
        </div>
        <div className="page-actions">
          <div className="search-input" style={{ position: 'relative' }}>
            <span className="search-icon" aria-hidden="true">🔍</span>
            <label htmlFor="search-cursos" className="sr-only">Buscar cursos</label>
            <input
              id="search-cursos"
              type="text"
              placeholder="Buscar curso..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-field"
              aria-label="Buscar cursos"
            />
          </div>
          <Button 
            variant="primary"
            onClick={() => {
              setSelectedCurso(null);
              setShowModal(true);
            }}
          >
            ➕ Nuevo Curso
          </Button>
        </div>
      </div>

      <Table
        columns={columns}
        data={cursos}
        loading={loading}
        emptyMessage="No hay cursos registrados"
        caption="Listado de cursos"
      />

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={selectedCurso ? 'Editar Curso' : 'Nuevo Curso'}
        size="lg"
      >
        <CursoForm
          initialData={selectedCurso}
          onSuccess={() => {
            setShowModal(false);
            loadCursos();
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

export default CursosList;