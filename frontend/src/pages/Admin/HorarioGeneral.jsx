/**
 * ============================================
 * ADMIN HORARIO GENERAL - Horario general Lun-Vie
 * ============================================
 * Genera un horario completo de lunes a viernes.
 * Permite modificar horarios, orden de materias y lecciones.
 * Soporta filtrado por sucursal y docente.
 * ============================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import { horariosGeneralesApi, docentesApi, cursosApi, sucursalesApi } from '../../api';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import Modal from '../../components/common/Modal';
import { useI18n } from '../../i18n/I18nContext';
import toast from 'react-hot-toast';

const DIAS = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];

const AdminHorarioGeneral = () => {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [horarios, setHorarios] = useState([]);
  const [docentes, setDocentes] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [sucursales, setSucursales] = useState([]);
  const [filterSucursal, setFilterSucursal] = useState('');
  const [filterDocente, setFilterDocente] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    dia: 'LUNES',
    hora_inicio: '07:00',
    hora_fin: '08:00',
    docente_id: '',
    curso_id: '',
    sucursal_id: '',
    materia: '',
    aula: '',
    activo: true,
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterSucursal) params.sucursal_id = filterSucursal;
      if (filterDocente) params.docente_id = filterDocente;
      const [horariosRes, docentesRes, cursosRes, sucursalesRes] = await Promise.all([
        horariosGeneralesApi.getAll(params),
        docentesApi.getAll(),
        cursosApi.getAll(),
        sucursalesApi.getAll(),
      ]);
      setHorarios(horariosRes.data || []);
      setDocentes(docentesRes.data || []);
      setCursos(cursosRes.data || []);
      setSucursales(sucursalesRes.data || []);
    } catch (error) {
      toast.error(t('common.error') || 'Error al cargar horarios');
    } finally {
      setLoading(false);
    }
  }, [filterSucursal, filterDocente, t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Build a grid: dia -> sorted by hora_inicio
  const horarioGrid = DIAS.reduce((acc, dia) => {
    acc[dia] = horarios
      .filter((h) => h.dia === dia)
      .sort((a, b) => (a.hora_inicio || '').localeCompare(b.hora_inicio || ''));
    return acc;
  }, {});

  // Collect all unique time slots across all days
  const allTimeSlots = [
    ...new Set(horarios.map((h) => `${h.hora_inicio}-${h.hora_fin}`)),
  ].sort();

  const docenteNombre = (id) => {
    const d = docentes.find((d) => d.id === id);
    return d ? `${d.nombres} ${d.apellidos}` : '—';
  };

  const cursoNombre = (id) => {
    const c = cursos.find((c) => c.id === id);
    return c ? c.nombre : '—';
  };

  const sucursalNombre = (id) => {
    const s = sucursales.find((s) => s.id === id);
    return s ? `${s.nombre} (${s.zona})` : '';
  };

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        dia: item.dia || 'LUNES',
        hora_inicio: item.hora_inicio || '07:00',
        hora_fin: item.hora_fin || '08:00',
        docente_id: item.docente_id || '',
        curso_id: item.curso_id || '',
        sucursal_id: item.sucursal_id || '',
        materia: item.materia || '',
        aula: item.aula || '',
        activo: item.activo !== false && item.activo !== 0,
      });
    } else {
      setEditingItem(null);
      setFormData({
        dia: 'LUNES',
        hora_inicio: '07:00',
        hora_fin: '08:00',
        docente_id: '',
        curso_id: '',
        sucursal_id: filterSucursal || '',
        materia: '',
        aula: '',
        activo: true,
      });
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.hora_inicio || !formData.hora_fin) {
      toast.error('Debe especificar hora de inicio y fin');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        ...formData,
        docente_id: formData.docente_id ? parseInt(formData.docente_id) : null,
        curso_id: formData.curso_id ? parseInt(formData.curso_id) : null,
        sucursal_id: formData.sucursal_id ? parseInt(formData.sucursal_id) : null,
      };
      if (editingItem) {
        await horariosGeneralesApi.update(editingItem.id, payload);
        toast.success('Horario actualizado exitosamente');
      } else {
        await horariosGeneralesApi.create(payload);
        toast.success('Clase agregada al horario exitosamente');
      }
      setShowModal(false);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al guardar horario');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta clase del horario?')) return;
    try {
      await horariosGeneralesApi.delete(id);
      toast.success('Clase eliminada del horario');
      loadData();
    } catch (error) {
      toast.error('Error al eliminar clase');
    }
  };

  if (loading) return <Spinner label={t('common.loading')} />;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('horario.title')}</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--spacing-1)' }}>
            Horario completo de lunes a viernes — modificable
          </p>
        </div>
        <div className="page-actions">
          <Button variant="primary" onClick={() => handleOpenModal()}>
            + {t('horario.addLesson')}
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <div className="filter-bar" style={{ display: 'flex', gap: 'var(--spacing-3)', marginBottom: 'var(--spacing-4)', flexWrap: 'wrap' }}>
        <div className="form-group" style={{ flex: '1 1 200px' }}>
          <label className="form-label">Sucursal</label>
          <select
            className="form-input"
            value={filterSucursal}
            onChange={(e) => setFilterSucursal(e.target.value)}
          >
            <option value="">Todas las sucursales</option>
            {sucursales.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre} — {s.zona}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group" style={{ flex: '1 1 200px' }}>
          <label className="form-label">Docente</label>
          <select
            className="form-input"
            value={filterDocente}
            onChange={(e) => setFilterDocente(e.target.value)}
          >
            <option value="">Todos los docentes</option>
            {docentes.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombres} {d.apellidos}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid de horario */}
      <div className="horario-grid-container" style={{ overflowX: 'auto' }}>
        <table className="table horario-table" style={{ minWidth: '800px' }}>
          <thead>
            <tr>
              <th style={{ width: '120px', position: 'sticky', left: 0, background: 'var(--surface)' }}>Hora</th>
              {DIAS.slice(0, 5).map((dia) => (
                <th key={dia}>{t(`horario.${dia.toLowerCase().replace('miercoles', 'wednesday').replace('lunes', 'monday').replace('martes', 'tuesday').replace('jueves', 'thursday').replace('viernes', 'friday')}`)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {allTimeSlots.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '40px' }}>
                  No hay clases programadas. Haga clic en "Agregar Clase" para comenzar.
                </td>
              </tr>
            ) : (
              allTimeSlots.map((slot) => {
                const [inicio, fin] = slot.split('-');
                return (
                  <tr key={slot}>
                    <td style={{ fontWeight: 600, position: 'sticky', left: 0, background: 'var(--surface)' }}>
                      {inicio} - {fin}
                    </td>
                    {DIAS.slice(0, 5).map((dia) => {
                      const clases = horarioGrid[dia].filter(
                        (h) => `${h.hora_inicio}-${h.hora_fin}` === slot
                      );
                      return (
                        <td key={dia} style={{ verticalAlign: 'top' }}>
                          {clases.length === 0 ? (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.85em' }}>—</span>
                          ) : (
                            clases.map((c) => (
                              <div
                                key={c.id}
                                className="horario-cell"
                                style={{
                                  background: 'var(--primary-50)',
                                  border: '1px solid var(--primary-200)',
                                  borderRadius: 'var(--radius-md)',
                                  padding: 'var(--spacing-2)',
                                  marginBottom: 'var(--spacing-1)',
                                  cursor: 'pointer',
                                }}
                                onClick={() => handleOpenModal(c)}
                              >
                                <div style={{ fontWeight: 600, color: 'var(--primary-700)' }}>
                                  {c.materia || cursoNombre(c.curso_id)}
                                </div>
                                <div style={{ fontSize: '0.8em', color: 'var(--text-secondary)' }}>
                                  {docenteNombre(c.docente_id)}
                                </div>
                                {c.aula && (
                                  <div style={{ fontSize: '0.75em', color: 'var(--text-muted)' }}>
                                    📍 {c.aula}
                                  </div>
                                )}
                                {c.sucursal_nombre && (
                                  <div style={{ fontSize: '0.75em', color: 'var(--secondary-600)' }}>
                                    {c.sucursal_nombre}
                                  </div>
                                )}
                                <button
                                  className="horario-delete-btn"
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--danger)',
                                    cursor: 'pointer',
                                    fontSize: '0.75em',
                                    padding: '2px 4px',
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDelete(c.id);
                                  }}
                                  aria-label="Eliminar clase"
                                >
                                  ✕
                                </button>
                              </div>
                            ))
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal de edición/creación */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingItem ? 'Editar Clase' : t('horario.addLesson')}
      >
        <div className="form-grid" style={{ display: 'grid', gap: 'var(--spacing-3)' }}>
          <div className="form-group">
            <label className="form-label">Día</label>
            <select
              className="form-input"
              value={formData.dia}
              onChange={(e) => setFormData({ ...formData, dia: e.target.value })}
            >
              {DIAS.map((d) => (
                <option key={d} value={d}>
                  {d === 'LUNES' ? 'Lunes' : d === 'MARTES' ? 'Martes' : d === 'MIERCOLES' ? 'Miércoles' : d === 'JUEVES' ? 'Jueves' : d === 'VIERNES' ? 'Viernes' : d === 'SABADO' ? 'Sábado' : 'Domingo'}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-3)' }}>
            <div className="form-group">
              <label className="form-label">Hora Inicio</label>
              <input
                type="time"
                className="form-input"
                value={formData.hora_inicio}
                onChange={(e) => setFormData({ ...formData, hora_inicio: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Hora Fin</label>
              <input
                type="time"
                className="form-input"
                value={formData.hora_fin}
                onChange={(e) => setFormData({ ...formData, hora_fin: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Materia</label>
            <input
              type="text"
              className="form-input"
              value={formData.materia}
              onChange={(e) => setFormData({ ...formData, materia: e.target.value })}
              placeholder="Nombre de la materia"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Docente</label>
            <select
              className="form-input"
              value={formData.docente_id}
              onChange={(e) => setFormData({ ...formData, docente_id: e.target.value })}
            >
              <option value="">Sin asignar</option>
              {docentes.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nombres} {d.apellidos}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Curso</label>
            <select
              className="form-input"
              value={formData.curso_id}
              onChange={(e) => setFormData({ ...formData, curso_id: e.target.value })}
            >
              <option value="">Sin asignar</option>
              {cursos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-3)' }}>
            <div className="form-group">
              <label className="form-label">Sucursal</label>
              <select
                className="form-input"
                value={formData.sucursal_id}
                onChange={(e) => setFormData({ ...formData, sucursal_id: e.target.value })}
              >
                <option value="">Sin asignar</option>
                {sucursales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre} — {s.zona}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Aula</label>
              <input
                type="text"
                className="form-input"
                value={formData.aula}
                onChange={(e) => setFormData({ ...formData, aula: e.target.value })}
                placeholder="Ej: A-101"
              />
            </div>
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

export default AdminHorarioGeneral;
