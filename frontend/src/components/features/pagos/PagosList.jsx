/**
 * ============================================
 * PAGOS LIST - Listado de pagos
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { pagosApi } from '../../../api';
import Table from '../../common/Table';
import Button from '../../common/Button';
import Modal from '../../common/Modal';
import PagoForm from './PagoForm';
import toast from 'react-hot-toast';

const PagosList = () => {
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
    { key: 'monto', label: 'Monto', render: (v) => `S/. ${Number(v).toFixed(2)}` },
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
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pagos</h1>
          <p className="page-subtitle">Registro de pagos realizados</p>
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

    </div>
  );
};

export default PagosList;