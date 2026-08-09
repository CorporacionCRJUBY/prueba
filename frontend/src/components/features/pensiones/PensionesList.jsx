/**
 * ============================================
 * PENSIONES LIST - Listado de pensiones
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { pensionesApi } from '../../../api';
import Table from '../../common/Table';
import Button from '../../common/Button';
import Modal from '../../common/Modal';
import PensionForm from './PensionForm';
import CuotasList from './CuotasList';
import toast from 'react-hot-toast';

const PensionesList = () => {
  const [pensiones, setPensiones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showCuotasModal, setShowCuotasModal] = useState(false);
  const [selectedPension, setSelectedPension] = useState(null);
  const [filters, setFilters] = useState({
    estudiante_id: '',
    estado: '',
    year: new Date().getFullYear()
  });

  const loadPensiones = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.estudiante_id) {params.estudiante_id = filters.estudiante_id;}
      if (filters.estado) {params.estado = filters.estado;}
      if (filters.year) {params.year = filters.year;}
      
      const response = await pensionesApi.getAll(params);
      setPensiones(response.data || []);
    } catch (error) {
      console.error('Error al cargar pensiones:', error);
      toast.error('Error al cargar pensiones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPensiones();
  }, [filters]);

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de eliminar esta pensión? Se eliminarán también todas sus cuotas.')) {
      try {
        await pensionesApi.delete(id);
        toast.success('Pensión eliminada exitosamente');
        loadPensiones();
      } catch (error) {
        toast.error('Error al eliminar pensión');
      }
    }
  };

  const handleVerCuotas = (pension) => {
    setSelectedPension(pension);
    setShowCuotasModal(true);
  };

  const formatMoney = (amount) => {
    return `S/. ${parseFloat(amount || 0).toFixed(2)}`;
  };

  const getEstadoBadge = (estado) => {
    const badges = {
      'PENDIENTE': 'badge-warning',
      'PAGADA': 'badge-success',
      'VENCIDA': 'badge-danger',
      'PARCIAL': 'badge-info'
    };
    return badges[estado] || 'badge-secondary';
  };

  const columns = [
    { key: 'id', label: 'ID' },
    { 
      key: 'estudiante_nombre', 
      label: 'Estudiante',
      render: (value, row) => (
        <div>
          <strong>{value || 'Sin nombre'}</strong>
          {row.estudiante_codigo && <div><small>Código: {row.estudiante_codigo}</small></div>}
        </div>
      )
    },
    { 
      key: 'mes_formateado', 
      label: 'Periodo',
      render: (value) => value || '-'
    },
    { 
      key: 'monto', 
      label: 'Monto Total', 
      render: (v) => formatMoney(v) 
    },
    { 
      key: 'total_cuotas', 
      label: 'Cuotas',
      render: (value, row) => `${row.cuotas_pagadas || 0}/${value || 0}`
    },
    {
      key: 'estado_actual',
      label: 'Estado',
      render: (value) => (
        <span className={`badge ${getEstadoBadge(value)}`}>
          {value || 'PENDIENTE'}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (_, row) => (
        <div className="actions">
          <Button 
            variant="info" 
            size="sm"
            onClick={() => handleVerCuotas(row)}
            aria-label="Ver cuotas de la pensión"
          >
            💰
          </Button>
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
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pensiones</h1>
          <p className="page-subtitle">Gestión de pensiones mensuales</p>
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

      {/* Filtros */}
      <div className="filters">
        <label htmlFor="filter-estado" className="sr-only">Filtrar por estado</label>
        <select 
          id="filter-estado"
          value={filters.estado} 
          onChange={(e) => setFilters(prev => ({ ...prev, estado: e.target.value }))}
          className="filter-select"
          aria-label="Filtrar por estado"
        >
          <option value="">Todos los estados</option>
          <option value="PENDIENTE">Pendiente</option>
          <option value="PAGADA">Pagada</option>
          <option value="VENCIDA">Vencida</option>
        </select>
        
        <label htmlFor="filter-year" className="sr-only">Filtrar por año</label>
        <select 
          id="filter-year"
          value={filters.year} 
          onChange={(e) => setFilters(prev => ({ ...prev, year: e.target.value }))}
          className="filter-select"
          aria-label="Filtrar por año"
        >
          <option value="2024">2024</option>
          <option value="2025">2025</option>
          <option value="2026">2026</option>
        </select>
      </div>

      <Table
        columns={columns}
        data={pensiones}
        loading={loading}
        emptyMessage="No hay pensiones registradas"
        caption="Listado de pensiones"
      />

      {/* Modal para crear/editar pensión */}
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

      {/* Modal para ver cuotas */}
      {selectedPension && (
        <Modal
          isOpen={showCuotasModal}
          onClose={() => setShowCuotasModal(false)}
          title={`Cuotas - ${selectedPension.estudiante_nombre || 'Estudiante'} (${selectedPension.mes_formateado || ''})`}
          size="lg"
        >
          <CuotasList 
            pensionId={selectedPension.id}
            pensionData={selectedPension}
          />
        </Modal>
      )}

      <style>{`
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: var(--spacing-4);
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
        .filters {
          display: flex;
          gap: var(--spacing-3);
          margin-bottom: var(--spacing-4);
          flex-wrap: wrap;
        }
        .filter-select {
          padding: var(--spacing-2) var(--spacing-3);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          font-size: var(--text-sm);
          background: var(--bg-input);
          color: var(--text-primary);
          min-height: 44px;
          cursor: pointer;
          min-width: 160px;
        }
        .filter-select:focus {
          outline: none;
          border-color: var(--primary-500);
          box-shadow: 0 0 0 3px var(--primary-100);
        }
        .actions {
          display: flex;
          gap: var(--spacing-1);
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
        @media (max-width: 768px) {
          .page-header {
            flex-direction: column;
            align-items: stretch;
          }
          .page-actions {
            flex-direction: column;
            align-items: stretch;
          }
          .filters {
            flex-direction: column;
          }
          .filter-select {
            width: 100%;
          }
        }
        @media (prefers-contrast: high) {
          .filter-select {
            border: 2px solid var(--text-primary);
          }
          .filter-select:focus {
            outline: 3px solid var(--text-primary);
            outline-offset: 2px;
          }
        }
      `}</style>
    </div>
  );
};

export default PensionesList;