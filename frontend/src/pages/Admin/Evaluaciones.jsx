/**
 * ============================================
 * ADMIN EVALUACIONES - Gestión de evaluaciones
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { evaluacionesApi } from '../../api';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import EvaluacionForm from '../../components/features/evaluaciones/EvaluacionForm';
import toast from 'react-hot-toast';

const AdminEvaluaciones = () => {
  const [evaluaciones, setEvaluaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedEvaluacion, setSelectedEvaluacion] = useState(null);

  const loadEvaluaciones = async () => {
    try {
      setLoading(true);
      const response = await evaluacionesApi.getAll();
      setEvaluaciones(response.data || []);
    } catch (error) {
      toast.error('Error al cargar evaluaciones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvaluaciones();
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de eliminar esta evaluación?')) {
      try {
        await evaluacionesApi.delete(id);
        toast.success('Evaluación eliminada exitosamente');
        loadEvaluaciones();
      } catch (error) {
        toast.error('Error al eliminar evaluación');
      }
    }
  };

  const handlePublicar = async (id) => {
    try {
      await evaluacionesApi.publicar(id);
      toast.success('Evaluación publicada exitosamente');
      loadEvaluaciones();
    } catch (error) {
      toast.error('Error al publicar evaluación');
    }
  };

  const columns = [
    { key: 'codigo', label: 'Código' },
    { key: 'nombre', label: 'Nombre' },
    { key: 'curso_nombre', label: 'Curso' },
    { key: 'tipo', label: 'Tipo' },
    { key: 'ponderacion', label: 'Pond.' },
    {
      key: 'estado',
      label: 'Estado',
      render: (value) => (
        <span className={`badge ${value === 'PUBLICADA' ? 'badge-success' : 'badge-warning'}`}>
          {value || 'PENDIENTE'}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (_, row) => (
        <div className="actions">
          {row.estado !== 'PUBLICADA' && (
            <Button 
              variant="success" 
              size="sm"
              onClick={() => handlePublicar(row.id)}
              aria-label="Publicar evaluación"
            >
              📢
            </Button>
          )}
          <Button 
            variant="primary" 
            size="sm"
            onClick={() => {
              setSelectedEvaluacion(row);
              setShowModal(true);
            }}
            aria-label="Editar evaluación"
          >
            ✏️
          </Button>
          <Button 
            variant="danger" 
            size="sm"
            onClick={() => handleDelete(row.id)}
            aria-label="Eliminar evaluación"
          >
            🗑️
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Evaluaciones</h1>
          <p className="page-subtitle">Gestión de evaluaciones académicas</p>
        </div>
        <div className="page-actions">
          <Button 
            variant="primary"
            onClick={() => {
              setSelectedEvaluacion(null);
              setShowModal(true);
            }}
          >
            ➕ Nueva Evaluación
          </Button>
        </div>
      </div>

      <Table
        columns={columns}
        data={evaluaciones}
        loading={loading}
        emptyMessage="No hay evaluaciones registradas"
        caption="Listado de evaluaciones"
      />

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={selectedEvaluacion ? 'Editar Evaluación' : 'Nueva Evaluación'}
        size="lg"
      >
        <EvaluacionForm
          initialData={selectedEvaluacion}
          onSuccess={() => {
            setShowModal(false);
            loadEvaluaciones();
          }}
          onCancel={() => setShowModal(false)}
        />
      </Modal>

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
        .page-container {
          padding: var(--spacing-6);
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
        .page-subtitle {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          margin: var(--spacing-1) 0 0;
        }
        .page-actions {
          display: flex;
          gap: var(--spacing-3);
          align-items: center;
          flex-wrap: wrap;
        }
        .actions {
          display: flex;
          gap: var(--spacing-1);
          flex-wrap: wrap;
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
        }
      `}</style>
    </div>
  );
};

export default AdminEvaluaciones;