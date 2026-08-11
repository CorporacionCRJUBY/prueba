/**
 * ============================================
 * ADMIN SUCURSALES - Gestión de sucursales
 * ============================================
 * La escuela tiene 2 sucursales con el mismo nombre
 * pero diferentes zonas (cambiando ubicación, horario y agenda).
 * ============================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import { sucursalesApi } from '../../api';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import { useI18n } from '../../i18n/I18nContext';
import toast from 'react-hot-toast';

const AdminSucursales = () => {
  const { t } = useI18n();
  const [sucursales, setSucursales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [statsMap, setStatsMap] = useState({});
  const [formData, setFormData] = useState({
    nombre: '',
    zona: '',
    direccion: '',
    telefono: '',
    email: '',
    horario_apertura: '07:00',
    horario_cierre: '16:00',
    activo: true,
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await sucursalesApi.getAll();
      const data = response.data || [];
      setSucursales(data);
      // Load stats for each sucursal
      const stats = {};
      await Promise.all(
        data.map(async (s) => {
          try {
            const statRes = await sucursalesApi.getStats(s.id);
            stats[s.id] = statRes.data;
          } catch (e) {
            stats[s.id] = { estudiantes: 0, docentes: 0, cursos: 0 };
          }
        })
      );
      setStatsMap(stats);
    } catch (error) {
      toast.error('Error al cargar sucursales');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        nombre: item.nombre || '',
        zona: item.zona || '',
        direccion: item.direccion || '',
        telefono: item.telefono || '',
        email: item.email || '',
        horario_apertura: item.horario_apertura || '07:00',
        horario_cierre: item.horario_cierre || '16:00',
        activo: item.activo !== false && item.activo !== 0,
      });
    } else {
      setEditingItem(null);
      setFormData({
        nombre: 'NEW DIRECTION ACADEMY',
        zona: '',
        direccion: '',
        telefono: '',
        email: '',
        horario_apertura: '07:00',
        horario_cierre: '16:00',
        activo: true,
      });
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.nombre || !formData.zona) {
      toast.error('Nombre y zona son obligatorios');
      return;
    }
    try {
      setSaving(true);
      if (editingItem) {
        await sucursalesApi.update(editingItem.id, formData);
        toast.success('Sucursal actualizada exitosamente');
      } else {
        await sucursalesApi.create(formData);
        toast.success('Sucursal creada exitosamente');
      }
      setShowModal(false);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al guardar sucursal');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Desactivar esta sucursal? Los estudiantes y docentes asignados no serán eliminados.')) return;
    try {
      await sucursalesApi.delete(id);
      toast.success('Sucursal desactivada');
      loadData();
    } catch (error) {
      toast.error('Error al desactivar sucursal');
    }
  };

  const columns = [
    {
      key: 'nombre',
      label: t('sucursales.name'),
      render: (value) => <strong>{value}</strong>,
    },
    {
      key: 'zona',
      label: t('sucursales.zone'),
      render: (value) => <span className="badge badge-info">{value}</span>,
    },
    { key: 'direccion', label: t('sucursales.address'), render: (v) => v || '—' },
    { key: 'telefono', label: t('sucursales.phone'), render: (v) => v || '—' },
    {
      key: 'horario',
      label: t('sucursales.schedule'),
      render: (_, row) => `${row.horario_apertura || '07:00'} - ${row.horario_cierre || '16:00'}`,
    },
    {
      key: 'stats',
      label: 'Estudiantes / Docentes',
      render: (_, row) => {
        const s = statsMap[row.id] || {};
        return `${s.estudiantes || 0} / ${s.docentes || 0}`;
      },
    },
    {
      key: 'activo',
      label: 'Estado',
      render: (value) => (
        <span className={`badge ${value !== false && value !== 0 ? 'badge-success' : 'badge-danger'}`}>
          {value !== false && value !== 0 ? 'Activa' : 'Inactiva'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (_, row) => (
        <div className="actions">
          <Button variant="secondary" size="sm" onClick={() => handleOpenModal(row)}>
            Editar
          </Button>
          <Button variant="danger" size="sm" onClick={() => handleDelete(row.id)}>
            Desactivar
          </Button>
        </div>
      ),
    },
  ];

  if (loading) return <Spinner label={t('common.loading')} />;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('sucursales.title')}</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--spacing-1)' }}>
            Gestión de sedes — misma institución, diferentes zonas, horarios y agendas
          </p>
        </div>
        <div className="page-actions">
          <Button variant="primary" onClick={() => handleOpenModal()}>
            + {t('sucursales.new')}
          </Button>
        </div>
      </div>

      <Table columns={columns} data={sucursales} emptyMessage="No hay sucursales registradas" />

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingItem ? 'Editar Sucursal' : t('sucursales.new')}
      >
        <div className="form-grid" style={{ display: 'grid', gap: 'var(--spacing-3)' }}>
          <div className="form-group">
            <label className="form-label">{t('sucursales.name')} *</label>
            <input
              type="text"
              className="form-input"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              placeholder="NEW DIRECTION ACADEMY"
            />
          </div>
          <div className="form-group">
            <label className="form-label">{t('sucursales.zone')} *</label>
            <input
              type="text"
              className="form-input"
              value={formData.zona}
              onChange={(e) => setFormData({ ...formData, zona: e.target.value })}
              placeholder="Ej: Zona 10, Zona Centro"
            />
          </div>
          <div className="form-group">
            <label className="form-label">{t('sucursales.address')}</label>
            <input
              type="text"
              className="form-input"
              value={formData.direccion}
              onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-3)' }}>
            <div className="form-group">
              <label className="form-label">{t('sucursales.phone')}</label>
              <input
                type="text"
                className="form-input"
                value={formData.telefono}
                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-3)' }}>
            <div className="form-group">
              <label className="form-label">Hora Apertura</label>
              <input
                type="time"
                className="form-input"
                value={formData.horario_apertura}
                onChange={(e) => setFormData({ ...formData, horario_apertura: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Hora Cierre</label>
              <input
                type="time"
                className="form-input"
                value={formData.horario_cierre}
                onChange={(e) => setFormData({ ...formData, horario_cierre: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formData.activo}
                onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
              />
              Sucursal activa
            </label>
          </div>
          <div style={{ display: 'flex', gap: 'var(--spacing-3)', justifyContent: 'flex-end', marginTop: 'var(--spacing-3)' }}>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminSucursales;
