/**
 * ============================================
 * ADMIN PENSIONES - Gestión de pensiones
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { pensionesApi } from '../../api';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import PensionForm from '../../components/features/pensiones/PensionForm';
import toast from 'react-hot-toast';

const AdminPensiones = () => {
  const [pensiones, setPensiones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedPension, setSelectedPension] = useState(null);

  const loadPensiones = async () => {
    try {
      setLoading(true);
      const response = await pensionesApi.getAll();
      setPensiones(response.data || []);
    } catch (error) {
      toast.error('Error al cargar pensiones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPensiones();
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de eliminar esta pensión?')) {
      try {
        await pensionesApi.delete(id);
        toast.success('Pensión eliminada exitosamente');
        loadPensiones();
      } catch (error) {
        toast.error('Error al eliminar pensión');
      }
    }
  };

  const columns = [
    { key: 'id', label: 'ID' },
    { 
      key: 'estudiante_nombre', 
      label: 'Estudiante',
      render: (value, row) => value || (row.estudiante_nombres ? `${row.estudiante_nombres} ${row.estudiante_apellidos || ''}` : '—')
    },
    { 
      key: 'monto', 
      label: 'Monto Base', 
      render: (v) => v != null ? `S/. ${parseFloat(v).toFixed(2)}` : '—'
    }, 
    { 
      key: 'total_pagado', 
      label: 'Monto Pagado', 
      render: (v) => v != null ? `S/. ${parseFloat(v).toFixed(2)}` : 'S/. 0.00'
    }, 
    { key: 'total_cuotas', label: 'Cuotas', render: (v, row) => v ? `${row.cuotas_pagadas || 0}/${v}` : '-' },
    {
      key: 'estado_actual',
      label: 'Estado',
      render: (value, row) => {
        const estado = value || row.estado || 'PENDIENTE';
        const badgeClass = estado === 'PAGADA' ? 'badge-success' : estado === 'VENCIDA' ? 'badge-danger' : 'badge-warning';
        return <span className={`badge ${badgeClass}`}>{estado}</span>;
      }
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (_, row) => (
        <div className="actions">
          <Button 
            variant="primary" 
            size="sm"
            onClick={() => {
              setSelectedPension(row);
              setShowModal(true);
            }}
            aria-label="Editar pensión"
          >
            ✏️
          </Button>
          <Button 
            variant="danger" 
            size="sm"
            onClick={() => handleDelete(row.id)}
            aria-label="Eliminar pensión"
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
          <h1 className="page-title">Pensiones</h1>
          <p className="page-subtitle">Gestión de pensiones de estudiantes</p>
        </div>
        <div className="page-actions">
          <Button 
            variant="primary"
            onClick={() => {
              setSelectedPension(null);
              setShowModal(true);
            }}
          >
            ➕ Nueva Pensión
          </Button>
        </div>
      </div>

      <Table
        columns={columns}
        data={pensiones}
        loading={loading}
        emptyMessage="No hay pensiones registradas"
        caption="Listado de pensiones"
      />

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={selectedPension ? 'Editar Pensión' : 'Nueva Pensión'}
        size="lg"
      >
        <PensionForm
          initialData={selectedPension}
          onSuccess={() => {
            setShowModal(false);
            loadPensiones();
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

export default AdminPensiones;