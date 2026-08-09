/**
 * ============================================
 * ASISTENCIAS LIST - Listado de asistencias
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { asistenciasApi } from '../../../api';
import Table from '../../common/Table';
import Button from '../../common/Button';
import Modal from '../../common/Modal';
import AsistenciaRegister from './AsistenciaRegister';
import toast from 'react-hot-toast';

const AsistenciasList = () => {
  const [asistencias, setAsistencias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filtros, setFiltros] = useState({ fecha_inicio: '', fecha_fin: '' });

  const loadAsistencias = async () => {
    try {
      setLoading(true);
      const response = await asistenciasApi.getAll(filtros);
      setAsistencias(response.data || []);
    } catch (error) {
      toast.error('Error al cargar asistencias');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAsistencias();
  }, [filtros]);

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de eliminar este registro de asistencia?')) {
      try {
        await asistenciasApi.delete(id);
        toast.success('Asistencia eliminada exitosamente');
        loadAsistencias();
      } catch (error) {
        toast.error('Error al eliminar asistencia');
      }
    }
  };

  const columns = [
    { 
      key: 'estudiante_nombre', 
      label: 'Estudiante',
      render: (value, row) => value || (row.estudiante_nombres ? `${row.estudiante_nombres} ${row.estudiante_apellidos || ''}` : '—')
    },
    { key: 'curso_nombre', label: 'Curso' },
    { key: 'fecha', label: 'Fecha' },
    {
      key: 'tipo',
      label: 'Estado',
      render: (value) => {
        const tipos = {
          'P': { label: 'Presente', className: 'badge-success' },
          'T': { label: 'Tardanza', className: 'badge-warning' },
          'FJ': { label: 'Falta Justificada', className: 'badge-info' },
          'FI': { label: 'Falta Injustificada', className: 'badge-danger' }
        };
        const info = tipos[value] || tipos['P'];
        return <span className={`badge ${info.className}`}>{info.label}</span>;
      }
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
            aria-label="Eliminar asistencia"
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
          <h1 className="page-title">Asistencias</h1>
          <p className="page-subtitle">Registro de asistencia de estudiantes</p>
        </div>
        <div className="page-actions">
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <label htmlFor="fecha-inicio" className="sr-only">Fecha inicio</label>
            <input
              id="fecha-inicio"
              type="date"
              value={filtros.fecha_inicio}
              onChange={(e) => setFiltros(prev => ({ ...prev, fecha_inicio: e.target.value }))}
              className="filter-input"
              aria-label="Filtro fecha inicio"
            />
            <span style={{ color: 'var(--text-secondary)' }}>a</span>
            <label htmlFor="fecha-fin" className="sr-only">Fecha fin</label>
            <input
              id="fecha-fin"
              type="date"
              value={filtros.fecha_fin}
              onChange={(e) => setFiltros(prev => ({ ...prev, fecha_fin: e.target.value }))}
              className="filter-input"
              aria-label="Filtro fecha fin"
            />
            <Button 
              variant="secondary" 
              size="sm"
              onClick={() => setFiltros({ fecha_inicio: '', fecha_fin: '' })}
            >
              Limpiar
            </Button>
          </div>
          <Button 
            variant="primary"
            onClick={() => setShowModal(true)}
          >
            ➕ Registrar Asistencia
          </Button>
        </div>
      </div>

      <Table
        columns={columns}
        data={asistencias}
        loading={loading}
        emptyMessage="No hay registros de asistencia"
        caption="Listado de asistencias registradas"
      />

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Registrar Asistencia"
        size="lg"
      >
        <AsistenciaRegister
          onSuccess={() => {
            setShowModal(false);
            loadAsistencias();
          }}
          onCancel={() => setShowModal(false)}
        />
      </Modal>

      <style>{`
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
        .filter-input {
          padding: var(--spacing-2) var(--spacing-3);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          font-size: var(--text-sm);
          background: var(--bg-input);
          color: var(--text-primary);
          min-height: 44px;
        }
        .filter-input:focus {
          outline: none;
          border-color: var(--primary-500);
          box-shadow: 0 0 0 3px var(--primary-100);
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
        }
      `}</style>
    </div>
  );
};

export default AsistenciasList;