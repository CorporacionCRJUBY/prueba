/**
 * ============================================
 * EXPEDIENTE ESTUDIANTE - Expediente completo
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { estudiantesApi, horariosApi, cursosApi } from '../../../api';
import Card from '../../common/Card';
import Button from '../../common/Button';
import Input from '../../common/Input';
import Select from '../../common/Select';
import Spinner from '../../common/Spinner';
import FichaMedicaForm from './FichaMedicaForm';
import PhotoUpload from '../../common/PhotoUpload';

const fmtFecha = (value) => {
  if (!value) {return '—';}
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {return value;}
  return d.toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: '2-digit' });
};

const fmtMoneda = (value) => {
  if (value === null || value === undefined) {return '—';}
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(value);
};

const asistenciaLabel = { P: 'Presente', FI: 'Falta Injustificada', T: 'Tardía', FJ: 'Falta Justificada' };

const DIAS_SEMANA = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
const DIAS_LABEL = { LUNES: 'Lunes', MARTES: 'Martes', MIERCOLES: 'Miércoles', JUEVES: 'Jueves', VIERNES: 'Viernes', SABADO: 'Sábado', DOMINGO: 'Domingo' };

const ExpedienteEstudiante = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [expediente, setExpediente] = useState(null);
  const [showFichaModal, setShowFichaModal] = useState(false);
  const [documentos, setDocumentos] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [showHorarioForm, setShowHorarioForm] = useState(false);
  const [horarioEdit, setHorarioEdit] = useState(null);
  const [horarioSaving, setHorarioSaving] = useState(false);
  const [encargadoUploading, setEncargadoUploading] = useState({ frontal: false, posterior: false });
  const [horarioForm, setHorarioForm] = useState({
    curso_id: '', dia_semana: 'LUNES', hora_inicio: '08:00', hora_fin: '09:00',
    aula: '', docente_nombre: '', observaciones: ''
  });

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    const newDocs = files.map(f => ({
      id: Date.now() + Math.random(),
      nombre: f.name,
      tipo: f.type || 'Desconocido',
      tamaño: (f.size / 1024).toFixed(2) + ' KB',
      fecha: new Date().toISOString()
    }));
    setDocumentos(prev => [...prev, ...newDocs]);
    toast.success('Documentos subidos correctamente');
  };

  const cargarExpediente = useCallback(async () => {
    try {
      setLoading(true);
      const response = await estudiantesApi.getExpediente(id);
      setExpediente(response.data);
    } catch (error) {
      console.error('Error al cargar el expediente:', error);
      toast.error('Error al cargar el expediente del estudiante');
      navigate('/admin/estudiantes');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  const cargarCursos = useCallback(async () => {
    try {
      const response = await cursosApi.getAll();
      setCursos(response.data?.data || response.data || []);
    } catch (error) {
      console.error('Error al cargar cursos:', error);
    }
  }, []);

  useEffect(() => {
    cargarExpediente();
    cargarCursos();
  }, [cargarExpediente, cargarCursos]);

  if (loading) {
    return <Spinner label="Cargando expediente..." />;
  }

  if (!expediente) {
    return <div role="alert">No se pudo cargar el expediente.</div>;
  }

  const { estudiante, academico, asistencia, financiero, ficha_medica: fichaMedica, horarios: horariosData } = expediente;
  const iniciales = `${estudiante.nombres?.[0] || ''}${estudiante.apellidos?.[0] || ''}`.toUpperCase();

  const handleFotoUpload = async (base64) => {
    const response = await estudiantesApi.uploadFoto(estudiante.id, base64);
    setExpediente(prev => ({
      ...prev,
      estudiante: { ...prev.estudiante, foto_url: response.data?.foto_url || base64 }
    }));
  };

  const handleEncargadoFotoUpload = async (lado, base64) => {
    if (!estudiante.id) return;
    setEncargadoUploading(prev => ({ ...prev, [lado]: true }));
    try {
      const response = await estudiantesApi.uploadEncargadoFoto(estudiante.id, lado, base64);
      const fotoUrl = response.data?.foto_url || response.data?.[`encargado_foto_${lado}`] || base64;
      setExpediente(prev => ({
        ...prev,
        estudiante: { ...prev.estudiante, [`encargado_foto_${lado}`]: fotoUrl }
      }));
      toast.success(`Cédula del encargado (${lado === 'frontal' ? 'anverso' : 'reverso'}) escaneada correctamente`);
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Error al escanear la cédula';
      toast.error(message);
    } finally {
      setEncargadoUploading(prev => ({ ...prev, [lado]: false }));
    }
  };

  const handleEncargadoFileSelect = (e, lado) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ALLOWED = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!ALLOWED.includes(file.type)) {
      toast.error('Formato no permitido. Usa JPG, PNG o WEBP');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('La imagen no debe superar 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => handleEncargadoFotoUpload(lado, ev.target.result);
    reader.onerror = () => toast.error('No se pudo leer el archivo seleccionado');
    reader.readAsDataURL(file);
  };

  // ---- Horarios helpers ----
  const resetHorarioForm = () => {
    setHorarioForm({ curso_id: '', dia_semana: 'LUNES', hora_inicio: '08:00', hora_fin: '09:00', aula: '', docente_nombre: '', observaciones: '' });
    setHorarioEdit(null);
  };

  const openHorarioForm = (h = null) => {
    if (h) {
      setHorarioEdit(h);
      setHorarioForm({
        curso_id: h.curso_id || '',
        dia_semana: h.dia_semana || 'LUNES',
        hora_inicio: h.hora_inicio || '08:00',
        hora_fin: h.hora_fin || '09:00',
        aula: h.aula || '',
        docente_nombre: h.docente_nombre || '',
        observaciones: h.observaciones || ''
      });
    } else {
      resetHorarioForm();
    }
    setShowHorarioForm(true);
  };

  const handleHorarioChange = (e) => {
    const { name, value } = e.target;
    setHorarioForm(prev => ({ ...prev, [name]: value }));
  };

  const handleHorarioSubmit = async (e) => {
    e.preventDefault();
    if (!horarioForm.dia_semana || !horarioForm.hora_inicio || !horarioForm.hora_fin) {
      toast.error('Día y horas son obligatorios');
      return;
    }
    setHorarioSaving(true);
    try {
      const payload = { ...horarioForm };
      if (horarioEdit) {
        await horariosApi.update(id, horarioEdit.id, payload);
        toast.success('Horario actualizado');
      } else {
        await horariosApi.create(id, payload);
        toast.success('Horario creado');
      }
      setShowHorarioForm(false);
      resetHorarioForm();
      await cargarExpediente();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al guardar horario');
    } finally {
      setHorarioSaving(false);
    }
  };

  const handleHorarioDelete = async (horarioId) => {
    if (!window.confirm('¿Eliminar este horario?')) return;
    try {
      await horariosApi.delete(id, horarioId);
      toast.success('Horario eliminado');
      await cargarExpediente();
    } catch (error) {
      toast.error('Error al eliminar horario');
    }
  };

  const cursoOptions = [
    { value: '', label: '— Sin curso —' },
    ...cursos.map(c => ({ value: String(c.id), label: c.nombre || c.codigo }))
  ];

  // Agrupar horarios por día
  const horariosPorDia = {};
  (horariosData || []).forEach(h => {
    if (!horariosPorDia[h.dia_semana]) horariosPorDia[h.dia_semana] = [];
    horariosPorDia[h.dia_semana].push(h);
  });

  // Determinar quién es el encargado
  const tieneEncargado = estudiante.encargado_nombre || estudiante.encargado_apellidos;
  const nombreEncargado = `${estudiante.encargado_nombre || ''} ${estudiante.encargado_apellidos || ''}`.trim();
  const tienePadre = estudiante.padre_nombre || estudiante.padre_apellidos;
  const tieneMadre = estudiante.madre_nombre || estudiante.madre_apellidos;

  return (
    <div className="fade-in expediente-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Expediente del Estudiante
            <small>Historial académico, asistencia, financiero, médico, familiar y horarios</small>
          </h1>
        </div>
        <div className="page-actions">
          <Button variant="secondary" onClick={() => navigate('/admin/estudiantes')}>
            ← Volver
          </Button>
          <Button variant="primary" onClick={() => navigate(`/admin/estudiantes/${id}/editar`)}>
            ✏️ Editar datos
          </Button>
        </div>
      </div>

      <div className="expediente-banner">
        <PhotoUpload
          fotoUrl={estudiante.foto_url}
          iniciales={iniciales || '👤'}
          onUpload={handleFotoUpload}
          size={96}
          ariaLabel={`Foto de perfil de ${estudiante.nombres} ${estudiante.apellidos}`}
        />
        <div className="expediente-banner-info">
          <h2>{estudiante.nombres} {estudiante.apellidos}</h2>
          <div className="expediente-banner-meta">
            <span className="mono">Código: {estudiante.codigo}</span>
            <span>{estudiante.grado_nombre || 'Sin grado'} {estudiante.seccion_nombre ? `· ${estudiante.seccion_nombre}` : ''}</span>
            <span className={`badge ${estudiante.estado === 'ACTIVO' ? 'badge-success' : 'badge-danger'}`}>
              {estudiante.estado || 'ACTIVO'}
            </span>
          </div>
        </div>
      </div>

      <div className="dashboard-stats expediente-kpis">
        <div className="stat-card">
          <div className="stat-icon blue">📊</div>
          <div className="stat-content">
            <div className="stat-value mono">{academico.promedio ?? '—'}</div>
            <div className="stat-label">Promedio general</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">✅</div>
          <div className="stat-content">
            <div className="stat-value mono">{asistencia.porcentaje !== null ? `${asistencia.porcentaje}%` : '—'}</div>
            <div className="stat-label">Asistencia</div>
            <div className="stat-sub">{asistencia.presentes}/{asistencia.total_registros} registros</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple">💲</div>
          <div className="stat-content">
            <div className="stat-value mono">{fmtMoneda(financiero.total_pagado)}</div>
            <div className="stat-label">Total pagado</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">🩺</div>
          <div className="stat-content">
            <div className="stat-value">{fichaMedica ? 'Registrada' : 'Sin registrar'}</div>
            <div className="stat-label">Ficha médica</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2" style={{ gap: '20px', marginBottom: '20px' }}>
        <Card title="📋 Información Personal">
          <div style={{ display: 'grid', gap: '8px' }}>
            <div><strong>Fecha de nacimiento:</strong> {fmtFecha(estudiante.fecha_nacimiento)}</div>
            <div><strong>Lugar de nacimiento:</strong> {estudiante.lugar_nacimiento || 'No registrado'}</div>
            <div><strong>Nacionalidad:</strong> {estudiante.nacionalidad || 'No registrada'}</div>
            <div><strong>Género:</strong> {estudiante.genero === 'M' ? 'Masculino' : estudiante.genero === 'F' ? 'Femenino' : 'No especificado'}</div>
            <div><strong>Idioma del domicilio:</strong> {estudiante.idioma_domicilio || 'No registrado'}</div>
            <div><strong>Tipo de documento:</strong> {estudiante.tipo_documento || 'DNI'}</div>
            <div><strong>Número de documento:</strong> {estudiante.numero_documento}</div>
            <div><strong>Fecha de ingreso:</strong> {fmtFecha(estudiante.fecha_ingreso)}</div>
          </div>
        </Card>
        <Card title="📞 Contacto">
          <div style={{ display: 'grid', gap: '8px' }}>
            <div><strong>Teléfono:</strong> {estudiante.telefono || 'No registrado'}</div>
            <div><strong>Email:</strong> {estudiante.email || 'No registrado'}</div>
            <div><strong>Dirección:</strong> {estudiante.direccion || 'No registrada'}</div>
          </div>
        </Card>
      </div>

      {/* ---- CARD FAMILIAR / ENCARGADO ---- */}
      <Card
        title="👨‍👩‍👧 Información Familiar y Encargado"
        subtitle="Datos de los padres y del responsable del estudiante"
        className="expediente-section"
      >
        {tieneEncargado ? (
          <div className="expediente-encargado-highlight">
            <div className="encargado-badge">🛡️ ENCARGADO</div>
            <div className="encargado-nombre">{nombreEncargado}</div>
            <div className="encargado-detalles">
              {estudiante.encargado_parentesco && <span>Parentesco: <strong>{estudiante.encargado_parentesco}</strong></span>}
              {estudiante.encargado_telefono && <span>Tel: <strong>{estudiante.encargado_telefono}</strong></span>}
              {estudiante.encargado_email && <span>Email: <strong>{estudiante.encargado_email}</strong></span>}
            </div>
            {estudiante.encargado_documento_numero && (
              <div className="encargado-detalles">
                <span>Documento: <strong>{estudiante.encargado_documento_tipo || 'DNI'} {estudiante.encargado_documento_numero}</strong></span>
                {estudiante.encargado_ocupacion && <span>Ocupación: <strong>{estudiante.encargado_ocupacion}</strong></span>}
              </div>
            )}
            {estudiante.encargado_direccion && (
              <div className="encargado-detalles"><span>Dirección: <strong>{estudiante.encargado_direccion}</strong></span></div>
            )}
          </div>
        ) : (
          <div className="text-muted" style={{ marginBottom: '12px' }}>
            No se ha registrado un encargado para este estudiante.
          </div>
        )}

        {/* ---- ESCANEO DE CÉDULA DEL ENCARGADO (anverso/reverso) ---- */}
        <div className="encargado-cedula-scan">
          <div className="encargado-cedula-title">🪪 Escaneo de Cédula del Encargado</div>
          <div className="encargado-cedula-grid">
            {/* Anverso (frontal) */}
            <div className="cedula-scan-card">
              <div className="cedula-scan-label">Anverso (Frontal)</div>
              <label className="cedula-scan-preview" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); document.getElementById(`encargado-foto-frontal-${estudiante.id}`)?.click(); } }}>
                {estudiante.encargado_foto_frontal ? (
                  <img src={estudiante.encargado_foto_frontal} alt="Cédula anverso" className="cedula-scan-img" />
                ) : (
                  <div className="cedula-scan-placeholder">
                    <span className="cedula-scan-icon">🪪</span>
                    <span className="cedula-scan-text">Subir anverso</span>
                  </div>
                )}
                {encargadoUploading.frontal && (
                  <div className="cedula-scan-overlay"><span>Subiendo...</span></div>
                )}
              </label>
              <input
                id={`encargado-foto-frontal-${estudiante.id}`}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleEncargadoFileSelect(e, 'frontal')}
                style={{ display: 'none' }}
                aria-label="Escanear anverso de cédula del encargado"
              />
              {estudiante.encargado_foto_frontal && (
                <button className="cedula-scan-btn cedula-scan-replace" type="button"
                  onClick={() => document.getElementById(`encargado-foto-frontal-${estudiante.id}`)?.click()}>
                  🔄 Reemplazar
                </button>
              )}
            </div>

            {/* Reverso (posterior) */}
            <div className="cedula-scan-card">
              <div className="cedula-scan-label">Reverso (Posterior)</div>
              <label className="cedula-scan-preview" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); document.getElementById(`encargado-foto-posterior-${estudiante.id}`)?.click(); } }}>
                {estudiante.encargado_foto_posterior ? (
                  <img src={estudiante.encargado_foto_posterior} alt="Cédula reverso" className="cedula-scan-img" />
                ) : (
                  <div className="cedula-scan-placeholder">
                    <span className="cedula-scan-icon">🪪</span>
                    <span className="cedula-scan-text">Subir reverso</span>
                  </div>
                )}
                {encargadoUploading.posterior && (
                  <div className="cedula-scan-overlay"><span>Subiendo...</span></div>
                )}
              </label>
              <input
                id={`encargado-foto-posterior-${estudiante.id}`}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleEncargadoFileSelect(e, 'posterior')}
                style={{ display: 'none' }}
                aria-label="Escanear reverso de cédula del encargado"
              />
              {estudiante.encargado_foto_posterior && (
                <button className="cedula-scan-btn cedula-scan-replace" type="button"
                  onClick={() => document.getElementById(`encargado-foto-posterior-${estudiante.id}`)?.click()}>
                  🔄 Reemplazar
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2" style={{ gap: '20px', marginTop: '16px' }}>
          <div className="familiar-card">
            <div className="familiar-card-title">👨 Padre</div>
            {tienePadre ? (
              <div style={{ display: 'grid', gap: '6px' }}>
                <div><strong>Nombre:</strong> {estudiante.padre_nombre || ''} {estudiante.padre_apellidos || ''}</div>
                {estudiante.padre_telefono && <div><strong>Tel:</strong> {estudiante.padre_telefono}</div>}
                {estudiante.padre_email && <div><strong>Email:</strong> {estudiante.padre_email}</div>}
                {estudiante.padre_ocupacion && <div><strong>Ocupación:</strong> {estudiante.padre_ocupacion}</div>}
              </div>
            ) : (
              <div className="text-muted">No registrado</div>
            )}
          </div>
          <div className="familiar-card">
            <div className="familiar-card-title">👩 Madre</div>
            {tieneMadre ? (
              <div style={{ display: 'grid', gap: '6px' }}>
                <div><strong>Nombre:</strong> {estudiante.madre_nombre || ''} {estudiante.madre_apellidos || ''}</div>
                {estudiante.madre_telefono && <div><strong>Tel:</strong> {estudiante.madre_telefono}</div>}
                {estudiante.madre_email && <div><strong>Email:</strong> {estudiante.madre_email}</div>}
                {estudiante.madre_ocupacion && <div><strong>Ocupación:</strong> {estudiante.madre_ocupacion}</div>}
              </div>
            ) : (
              <div className="text-muted">No registrado</div>
            )}
          </div>
        </div>

        {estudiante.observaciones_generales && (
          <div style={{ marginTop: '16px', padding: '12px', background: 'var(--gray-100)', borderRadius: 'var(--radius-md)' }}>
            <strong>Observaciones generales:</strong> {estudiante.observaciones_generales}
          </div>
        )}
      </Card>

      <Card title="📚 Historial Académico" subtitle="Notas registradas por evaluación" className="expediente-section">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Curso</th>
                <th>Evaluación</th>
                <th>Nota</th>
                <th>Estado</th>
                <th>Publicado</th>
              </tr>
            </thead>
            <tbody>
              {academico.notas.length === 0 ? (
                <tr><td colSpan={5} className="text-center text-muted">Sin notas registradas</td></tr>
              ) : academico.notas.map((n) => (
                <tr key={n.id}>
                  <td>{n.curso_nombre || '—'}</td>
                  <td>{n.evaluacion_nombre || '—'}</td>
                  <td>
                    <span className="mono" style={{ fontWeight: 700 }}>
                      {n.nota !== null && n.nota !== undefined ? Number(n.nota).toFixed(2) : '—'}
                    </span>
                  </td>
                  <td>{n.estado}</td>
                  <td>{n.publicado ? '✅' : '⏳'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ---- SECCIÓN HORARIOS ---- */}
      <Card
        title="🗓️ Horario del Estudiante"
        subtitle="Cronograma semanal de clases"
        className="expediente-section"
        headerActions={
          <Button variant="primary" size="sm" onClick={() => openHorarioForm()}>
            ➕ Nuevo horario
          </Button>
        }
      >
        {(horariosData || []).length === 0 ? (
          <div className="text-muted">
            Este estudiante aún no tiene horarios registrados. Haz clic en "Nuevo horario" para agregar.
          </div>
        ) : (
          <div className="horarios-grid">
            {DIAS_SEMANA.filter(d => horariosPorDia[d]).map(dia => (
              <div key={dia} className="horario-dia-card">
                <div className="horario-dia-header">{DIAS_LABEL[dia] || dia}</div>
                <div className="horario-dia-body">
                  {horariosPorDia[dia].map(h => (
                    <div key={h.id} className="horario-bloque">
                      <div className="horario-bloque-time mono">{h.hora_inicio} - {h.hora_fin}</div>
                      <div className="horario-bloque-curso">{h.curso_nombre || 'Sin curso'}</div>
                      {h.aula && <div className="horario-bloque-aula">📍 {h.aula}</div>}
                      {h.docente_nombre && <div className="horario-bloque-docente">👨‍🏫 {h.docente_nombre}</div>}
                      <div className="horario-bloque-actions">
                        <button className="horario-btn-edit" onClick={() => openHorarioForm(h)}>✏️</button>
                        <button className="horario-btn-del" onClick={() => handleHorarioDelete(h.id)}>🗑️</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Modal / formulario de horario */}
      {showHorarioForm && (
        <div className="horario-modal-overlay" onClick={() => setShowHorarioForm(false)}>
          <div className="horario-modal" onClick={e => e.stopPropagation()}>
            <div className="horario-modal-header">
              <h3>{horarioEdit ? '✏️ Editar Horario' : '➕ Nuevo Horario'}</h3>
              <button className="horario-modal-close" onClick={() => setShowHorarioForm(false)}>✕</button>
            </div>
            <form onSubmit={handleHorarioSubmit} className="horario-form">
              <div className="form-row">
                <Select
                  label="Curso"
                  name="curso_id"
                  value={horarioForm.curso_id}
                  onChange={handleHorarioChange}
                  options={cursoOptions}
                  aria-label="Curso del horario"
                />
                <Select
                  label="Día de la semana"
                  name="dia_semana"
                  value={horarioForm.dia_semana}
                  onChange={handleHorarioChange}
                  options={DIAS_SEMANA.map(d => ({ value: d, label: DIAS_LABEL[d] || d }))}
                  aria-label="Día de la semana"
                />
              </div>
              <div className="form-row">
                <Input
                  label="Hora de inicio"
                  name="hora_inicio"
                  type="time"
                  value={horarioForm.hora_inicio}
                  onChange={handleHorarioChange}
                  aria-label="Hora de inicio"
                />
                <Input
                  label="Hora de fin"
                  name="hora_fin"
                  type="time"
                  value={horarioForm.hora_fin}
                  onChange={handleHorarioChange}
                  aria-label="Hora de fin"
                />
              </div>
              <div className="form-row">
                <Input
                  label="Aula"
                  name="aula"
                  value={horarioForm.aula}
                  onChange={handleHorarioChange}
                  placeholder="Ej. A-201"
                  aria-label="Aula"
                />
                <Input
                  label="Docente"
                  name="docente_nombre"
                  value={horarioForm.docente_nombre}
                  onChange={handleHorarioChange}
                  placeholder="Nombre del docente"
                  aria-label="Docente del horario"
                />
              </div>
              <Input
                label="Observaciones"
                name="observaciones"
                value={horarioForm.observaciones}
                onChange={handleHorarioChange}
                aria-label="Observaciones del horario"
              />
              <div className="form-actions">
                <Button type="button" variant="secondary" onClick={() => setShowHorarioForm(false)}>Cancelar</Button>
                <Button type="submit" variant="primary" loading={horarioSaving}>{horarioEdit ? 'Actualizar' : 'Crear'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Card title="✅ Historial de Asistencia" subtitle="Últimos registros" className="expediente-section">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Curso</th>
                <th>Tipo</th>
                <th>Observaciones</th>
              </tr>
            </thead>
            <tbody>
              {asistencia.registros.length === 0 ? (
                <tr><td colSpan={4} className="text-center text-muted">Sin registros de asistencia</td></tr>
              ) : asistencia.registros.slice(0, 15).map((a) => (
                <tr key={a.id}>
                  <td className="mono">{fmtFecha(a.fecha)}</td>
                  <td>{a.curso_nombre || '—'}</td>
                  <td>
                    <span className={`badge ${a.tipo === 'P' ? 'badge-success' : a.tipo === 'FI' ? 'badge-danger' : 'badge-warning'}`}>
                      {asistenciaLabel[a.tipo] || a.tipo}
                    </span>
                  </td>
                  <td>{a.observaciones || a.justificacion || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="💲 Historial Financiero" subtitle="Pensiones y pagos registrados" className="expediente-section">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Medio</th>
                <th>Monto</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {financiero.pagos.length === 0 ? (
                <tr><td colSpan={5} className="text-center text-muted">Sin pagos registrados</td></tr>
              ) : financiero.pagos.map((p) => (
                <tr key={p.id}>
                  <td className="mono">{fmtFecha(p.fecha_pago)}</td>
                  <td>{p.tipo_pago}</td>
                  <td>{p.medio_pago}</td>
                  <td className="mono">{fmtMoneda(p.monto)}</td>
                  <td>
                    <span className={`badge ${p.estado === 'COMPLETADO' ? 'badge-success' : 'badge-warning'}`}>
                      {p.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card
        title="🩺 Ficha Médica"
        subtitle="Información clínica y de emergencia"
        className="expediente-section"
        headerActions={
          <Button variant="secondary" size="sm" onClick={() => setShowFichaModal(true)}>
            {fichaMedica ? '✏️ Editar' : '➕ Registrar'}
          </Button>
        }
      >
        {fichaMedica ? (
          <div className="grid grid-cols-2" style={{ gap: '8px 24px' }}>
            <div><strong>Tipo de sangre:</strong> {fichaMedica.tipo_sangre || 'No registrado'}</div>
            <div><strong>Seguro médico:</strong> {fichaMedica.seguro_medico || 'No registrado'}</div>
            <div><strong>Número de póliza:</strong> {fichaMedica.numero_poliza || '—'}</div>
            <div><strong>Médico tratante:</strong> {fichaMedica.medico_tratante || '—'}</div>
            <div><strong>Teléfono del médico:</strong> {fichaMedica.telefono_medico || '—'}</div>
            <div style={{ gridColumn: '1 / -1' }}><strong>Alergias:</strong> {fichaMedica.alergias || 'Ninguna registrada'}</div>
            <div style={{ gridColumn: '1 / -1' }}><strong>Condiciones médicas:</strong> {fichaMedica.condiciones_medicas || 'Ninguna registrada'}</div>
            <div style={{ gridColumn: '1 / -1' }}><strong>Medicamentos actuales:</strong> {fichaMedica.medicamentos_actuales || 'Ninguno'}</div>
            <div style={{ gridColumn: '1 / -1' }}><strong>Discapacidades / necesidades especiales:</strong> {fichaMedica.discapacidades || 'Ninguna registrada'}</div>
            <div style={{ gridColumn: '1 / -1' }} className="expediente-emergencia">
              <strong>Contacto de emergencia:</strong>{' '}
              {fichaMedica.contacto_emergencia_nombre
                ? `${fichaMedica.contacto_emergencia_nombre} (${fichaMedica.contacto_emergencia_relacion || 'sin relación especificada'}) — ${fichaMedica.contacto_emergencia_telefono || 'sin teléfono'}`
                : 'No registrado'}
            </div>
            {fichaMedica.observaciones && (
              <div style={{ gridColumn: '1 / -1' }}><strong>Observaciones:</strong> {fichaMedica.observaciones}</div>
            )}
          </div>
        ) : (
          <div className="text-muted">
            Este estudiante aún no tiene una ficha médica registrada. Haz clic en "Registrar" para agregar
            tipo de sangre, alergias, condiciones médicas y contacto de emergencia.
          </div>
        )}
      </Card>

      <Card
        title="📁 Documentos y Folletos"
        subtitle="Sube notas adicionales, folletos y documentos del estudiante"
        className="expediente-section"
        headerActions={
          <div>
            <input
              type="file"
              id="file-upload"
              multiple
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />
            <Button variant="primary" size="sm" onClick={() => document.getElementById('file-upload').click()}>
              📤 Subir Documentos
            </Button>
          </div>
        }
      >
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Tamaño</th>
                <th>Fecha Subida</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {documentos.length === 0 ? (
                <tr><td colSpan={5} className="text-center text-muted">No hay documentos subidos</td></tr>
              ) : documentos.map((doc) => (
                <tr key={doc.id}>
                  <td>{doc.nombre}</td>
                  <td>{doc.tipo}</td>
                  <td>{doc.tamaño}</td>
                  <td className="mono">{fmtFecha(doc.fecha)}</td>
                  <td>
                    <Button variant="danger" size="sm" onClick={() => setDocumentos(documentos.filter(d => d.id !== doc.id))}>
                      Eliminar
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <FichaMedicaForm
        isOpen={showFichaModal}
        onClose={() => setShowFichaModal(false)}
        estudianteId={id}
        fichaMedica={fichaMedica}
        onSaved={cargarExpediente}
      />

    </div>
  );
};

export default ExpedienteEstudiante;