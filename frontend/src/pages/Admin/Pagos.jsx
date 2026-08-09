/**
 * ============================================
 * ADMIN PAGOS - Gestión de pagos
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { pagosApi } from '../../api';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import PagoForm from '../../components/features/pagos/PagoForm';
import toast from 'react-hot-toast';

const AdminPagos = () => {
  const [pagos, setPagos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const loadPagos = async () => {
    try {
      setLoading(true);
      const response = await pagosApi.getAll();
      setPagos(response.data || []);
    } catch (error) {
      toast.error('Error al cargar pagos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPagos();
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de eliminar este pago?')) {
      try {
        await pagosApi.delete(id);
        toast.success('Pago eliminado exitosamente');
        loadPagos();
      } catch (error) {
        toast.error('Error al eliminar pago');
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
    { key: 'fecha_pago', label: 'Fecha' },
    { 
      key: 'monto', 
      label: 'Monto', 
      render: (v) => `S/. ${parseFloat(v).toFixed(2)}` 
    },
    { key: 'medio_pago', label: 'Medio' },
    {
      key: 'estado',
      label: 'Estado',
      render: (value) => (
        <span className={`badge ${value === 'COMPLETADO' ? 'badge-success' : 'badge-warning'}`}>
          {value || 'COMPLETADO'}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (_, row) => (
        <div className="actions">
          <Button 
            variant="danger" 
            size="sm"
            onClick={() => handleDelete(row.id)}
            aria-label="Eliminar pago"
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
          <h1 className="page-title">Pagos</h1>
          <p className="page-subtitle">Registro de pagos de pensiones</p>
        </div>
        <div className="page-actions">
          <Button 
            variant="primary"
            onClick={() => setShowModal(true)}
          >
            ➕ Registrar Pago
          </Button>
        </div>
      </div>

      <Table
        columns={columns}
        data={pagos}
        loading={loading}
        emptyMessage="No hay pagos registrados"
        caption="Listado de pagos"
      />

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Registrar Pago"
        size="lg"
      >
        <PagoForm
          onSuccess={() => {
            setShowModal(false);
            loadPagos();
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

export default AdminPagos;