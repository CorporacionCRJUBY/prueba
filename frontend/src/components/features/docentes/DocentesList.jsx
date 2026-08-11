/**
 * ============================================
 * DOCENTES LIST - Listado de docentes
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { docentesApi } from '../../../api';
import Table from '../../common/Table';
import Button from '../../common/Button';
import Modal from '../../common/Modal';
import DocenteForm from './DocenteForm';
import toast from 'react-hot-toast';

const DocentesList = () => {
  const [docentes, setDocentes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedDocente, setSelectedDocente] = useState(null);

  const loadDocentes = async () => {
    try {
      setLoading(true);
      const response = await docentesApi.getAll({ search: searchTerm });
      setDocentes(response.data || []);
    } catch (error) {
      toast.error('Error al cargar docentes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocentes();
  }, [searchTerm]);

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de eliminar este docente?')) {
      try {
        await docentesApi.delete(id);
        toast.success('Docente eliminado exitosamente');
        loadDocentes();
      } catch (error) {
        toast.error('Error al eliminar docente');
      }
    }
  };

  const columns = [
    { key: 'codigo', label: 'Código' },
    { key: 'nombres', label: 'Nombres' },
    { key: 'apellidos', label: 'Apellidos' },
    { key: 'especialidad', label: 'Especialidad' },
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
            variant="primary" 
            size="sm"
            onClick={() => {
              setSelectedDocente(row);
              setShowModal(true);
            }}
            aria-label="Editar docente"
          >
            ✏️
          </Button>
          <Button 
            variant="danger" 
            size="sm"
            onClick={() => handleDelete(row.id)}
            aria-label="Eliminar docente"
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
          <h1 className="page-title">Docentes</h1>
          <p className="page-subtitle">Gestión de docentes</p>
        </div>
        <div className="page-actions">
          <div className="search-input" style={{ position: 'relative' }}>
            <span className="search-icon" aria-hidden="true">🔍</span>
            <label htmlFor="search-docentes" className="sr-only">Buscar docentes</label>
            <input
              id="search-docentes"
              type="text"
              placeholder="Buscar docente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-field"
              aria-label="Buscar docentes"
            />
          </div>
          <Button 
            variant="primary"
            onClick={() => {
              setSelectedDocente(null);
              setShowModal(true);
            }}
          >
            ➕ Nuevo Docente
          </Button>
        </div>
      </div>

      <Table
        columns={columns}
        data={docentes}
        loading={loading}
        emptyMessage="No hay docentes registrados"
        caption="Listado de docentes"
      />

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={selectedDocente ? 'Editar Docente' : 'Nuevo Docente'}
        size="lg"
      >
        <DocenteForm
          initialData={selectedDocente}
          onSuccess={() => {
            setShowModal(false);
            loadDocentes();
          }}
          onCancel={() => setShowModal(false)}
        />
      </Modal>

    </div>
  );
};

export default DocentesList;