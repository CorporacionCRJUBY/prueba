/**
 * ============================================
 * ADMIN PLANILLA ASISTENCIAS - Planilla de asistencias por grupos
 * ============================================
 * Vista dinámica de planilla de asistencia por grupo/sección
 * Permite marcar asistencia masiva de todos los estudiantes de un grupo
 * ============================================
 */

import React, { useState, useEffect, useMemo } from 'react';
import { asistenciasApi, cursosApi } from '../../api';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const PlanillaAsistencias = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cursos, setCursos] = useState([]);
  const [selectedCurso, setSelectedCurso] = useState(null);
  const [estudiantes, setEstudiantes] = useState([]);
  const [selectedFecha, setSelectedFecha] = useState(new Date().toISOString().split('T')[0]);
  const [asistenciaForm, setAsistenciaForm] = useState({});
  const [isLocked, setIsLocked] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [stats, setStats] = useState({ P: 0, T: 0, FJ: 0, FI: 0 });

  // Cargar cursos disponibles
  useEffect(() => {
    const loadCursos = async () => {
      try {
        setLoading(true);
        const response = await cursosApi.getAll();
        const cursosData = response.data || [];
        setCursos(cursosData);
        // Auto-seleccionar el primer curso si hay solo uno o si no hay selección
        if (cursosData.length > 0 && !selectedCurso) {
          handleSelectCurso(cursosData[0]);
        }
      } catch (error) {
        console.error('Error al cargar cursos:', error);
        toast.error('Error al cargar los cursos');
      } finally {
        setLoading(false);
      }
    };
    loadCursos();
  }, []);

  // Cargar estudiantes y asistencias cuando cambia el curso o la fecha
  const loadEstudiantesYAsistencias = async (cursoId, fecha) => {
    try {
      setLoading(true);
      const response = await cursosApi.getEstudiantes(cursoId);
      const estudiantesData = response.data || [];
      setEstudiantes(estudiantesData);

      // Buscar asistencias existentes para esta fecha
      const existingRes = await asistenciasApi.getAll({ curso_id: cursoId, fecha: fecha });
      const existingAsistencias = existingRes.data || [];

      const form = {};
      let locked = false;

      if (existingAsistencias.length > 0) {
        locked = true;
        estudiantesData.forEach((est) => {
          const found = existingAsistencias.find((a) => a.estudiante_id === est.id);
          form[est.id] = {
            tipo: found ? found.tipo : 'P',
            observaciones: found ? found.observaciones || '' : '',
          };
        });
      } else {
        estudiantesData.forEach((est) => {
          form[est.id] = { tipo: 'P', observaciones: '' };
        });
      }

      setAsistenciaForm(form);
      setIsLocked(locked);
      updateStats(form);
    } catch (error) {
      console.error('Error al cargar estudiantes:', error);
      toast.error('Error al cargar los estudiantes del grupo');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCurso = (curso) => {
    setSelectedCurso(curso);
    if (curso) {
      loadEstudiantesYAsistencias(curso.id, selectedFecha);
    }
  };

  const handleFechaChange = (fecha) => {
    setSelectedFecha(fecha);
    if (selectedCurso) {
      loadEstudiantesYAsistencias(selectedCurso.id, fecha);
    }
  };

  const handleAsistenciaChange = (estudianteId, field, value) => {
    const newForm = {
      ...asistenciaForm,
      [estudianteId]: {
        ...asistenciaForm[estudianteId],
        [field]: value,
      },
    };
    setAsistenciaForm(newForm);
    updateStats(newForm);
  };

  // Marcar todos como presente/tardanza/falta
  const handleMarcarTodos = (tipo) => {
    const newForm = {};
    estudiantes.forEach((est) => {
      newForm[est.id] = {
        ...asistenciaForm[est.id],
        tipo,
      };
    });
    setAsistenciaForm(newForm);
    updateStats(newForm);
    toast.success(`Todos marcados como ${tipoLabels[tipo]}`);
  };

  const updateStats = (form) => {
    const newStats = { P: 0, T: 0, FJ: 0, FI: 0 };
    Object.values(form).forEach((item) => {
      if (item && newStats[item.tipo] !== undefined) {
        newStats[item.tipo]++;
      }
    });
    setStats(newStats);
  };

  const handleGuardar = async () => {
    if (!selectedCurso || estudiantes.length === 0) {
      toast.error('No hay estudiantes para registrar');
      return;
    }
    try {
      setSaving(true);
      const asistenciasData = Object.entries(asistenciaForm).map(([estudianteId, data]) => ({
        estudiante_id: parseInt(estudianteId),
        curso_id: selectedCurso.id,
        fecha: selectedFecha,
        tipo: data.tipo,
        observaciones: data.observaciones || null,
      }));

      await asistenciasApi.registerMassive({ asistencias: asistenciasData });
      toast.success(`Planilla de asistencia guardada — ${asistenciasData.length} registros`);
      setIsLocked(true);
    } catch (error) {
      console.error('Error al guardar planilla:', error);
      toast.error(error.response?.data?.message || 'Error al guardar la planilla');
    } finally {
      setSaving(false);
    }
  };

  // Filtrar estudiantes por texto de búsqueda
  const filteredEstudiantes = useMemo(() => {
    if (!filterText.trim()) return estudiantes;
    const text = filterText.toLowerCase();
    return estudiantes.filter(
      (est) =>
        `${est.nombres} ${est.apellidos}`.toLowerCase().includes(text) ||
        (est.codigo || '').toLowerCase().includes(text)
    );
  }, [estudiantes, filterText]);

  const tipoLabels = {
    P: 'Presente',
    T: 'Tardía',
    FJ: 'Falta Just.',
    FI: 'Falta Injust.',
  };

  const tipoConfig = {
    P: { label: 'Presente', icon: '✅', color: '#10b981', bg: '#ecfdf5', border: '#10b981' },
    T: { label: 'Tardía', icon: '⏰', color: '#f59e0b', bg: '#fffbeb', border: '#f59e0b' },
    FJ: { label: 'Falta Just.', icon: '📝', color: '#3b82f6', bg: '#eff6ff', border: '#3b82f6' },
    FI: { label: 'Falta Injust.', icon: '❌', color: '#ef4444', bg: '#fef2f2', border: '#ef4444' },
  };

  if (loading && !selectedCurso) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando planilla..." />
      </div>
    );
  }

  return (
    <div className="planilla-page fade-in">
      {/* Header con título dinámico */}
      <div className="planilla-header">
        <div className="planilla-header-info">
          <h1 className="planilla-title">
            <span className="title-icon">📋</span>
            Planilla de Asistencias
          </h1>
          <p className="planilla-subtitle">
            Registro de asistencia por grupo — marca el estado de cada estudiante
          </p>
        </div>
      </div>

      {/* Barra de controles dinámica */}
      <div className="planilla-controls">
        <div className="control-group">
          <label className="control-label">
            <span className="label-icon">📚</span>
            Grupo / Curso
          </label>
          <div className="custom-select-wrapper">
            <select
              value={selectedCurso?.id || ''}
              onChange={(e) => {
                const curso = cursos.find((c) => c.id === parseInt(e.target.value));
                handleSelectCurso(curso);
              }}
              className="custom-select"
              aria-label="Seleccionar grupo o curso"
            >
              {cursos.length === 0 && <option value="">No hay cursos disponibles</option>}
              {cursos.map((curso) => (
                <option key={curso.id} value={curso.id}>
                  {curso.nombre} — {curso.grado_nombre || 'Sin grado'}
                </option>
              ))}
            </select>
            <span className="select-arrow">▼</span>
          </div>
        </div>

        <div className="control-group">
          <label className="control-label">
            <span className="label-icon">📅</span>
            Fecha
          </label>
          <input
            type="date"
            value={selectedFecha}
            onChange={(e) => handleFechaChange(e.target.value)}
            className="custom-date-input"
            aria-label="Fecha de asistencia"
          />
        </div>

        <div className="control-group">
          <label className="control-label">
            <span className="label-icon">🔍</span>
            Buscar Estudiante
          </label>
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Nombre o código..."
            className="custom-search-input"
            aria-label="Buscar estudiante"
          />
        </div>
      </div>

      {/* Panel de estadísticas dinámico */}
      {selectedCurso && estudiantes.length > 0 && (
        <div className="stats-panel">
          <div className="stat-card stat-total">
            <div className="stat-icon">👥</div>
            <div className="stat-info">
              <span className="stat-value">{estudiantes.length}</span>
              <span className="stat-label">Total</span>
            </div>
          </div>
          {Object.entries(tipoConfig).map(([key, cfg]) => (
            <div
              key={key}
              className="stat-card"
              style={{ borderLeftColor: cfg.color, background: cfg.bg }}
            >
              <div className="stat-icon">{cfg.icon}</div>
              <div className="stat-info">
                <span className="stat-value" style={{ color: cfg.color }}>
                  {stats[key] || 0}
                </span>
                <span className="stat-label">{cfg.label}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Botones de acción rápida */}
      {selectedCurso && estudiantes.length > 0 && !isLocked && (
        <div className="quick-actions">
          <span className="quick-label">Marcar todos:</span>
          {Object.entries(tipoConfig).map(([key, cfg]) => (
            <button
              key={key}
              className="quick-btn"
              style={{ borderColor: cfg.color, color: cfg.color }}
              onClick={() => handleMarcarTodos(key)}
            >
              {cfg.icon} {cfg.label}
            </button>
          ))}
        </div>
      )}

      {/* Aviso de bloqueo */}
      {isLocked && (
        <div className="lock-notice">
          <span className="lock-icon">🔒</span>
          <span>
            La asistencia de esta fecha ya fue registrada. No se puede modificar.
          </span>
        </div>
      )}

      {/* Planilla de asistencia — tabla dinámica */}
      {selectedCurso && (
        <div className="planilla-table-container">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
              <Spinner size="md" label="Cargando estudiantes..." />
            </div>
          ) : filteredEstudiantes.length === 0 ? (
            <div className="empty-planilla">
              <span className="empty-icon">📭</span>
              <p>
                {estudiantes.length === 0
                  ? 'No hay estudiantes en este grupo'
                  : 'No se encontraron estudiantes con ese filtro'}
              </p>
            </div>
          ) : (
            <table className="planilla-table" role="table">
              <thead>
                <tr>
                  <th scope="col" className="col-num">#</th>
                  <th scope="col" className="col-codigo">Código</th>
                  <th scope="col" className="col-nombre">Estudiante</th>
                  <th scope="col" className="col-estado">Estado</th>
                  <th scope="col" className="col-obs">Observaciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredEstudiantes.map((est, index) => {
                  const formData = asistenciaForm[est.id] || { tipo: 'P', observaciones: '' };
                  const currentTipo = formData.tipo;
                  const cfg = tipoConfig[currentTipo] || tipoConfig.P;
                  return (
                    <tr
                      key={est.id}
                      className="planilla-row"
                      style={{ borderLeftColor: cfg.color }}
                    >
                      <td className="col-num">{index + 1}</td>
                      <td className="col-codigo">
                        <span className="codigo-badge">{est.codigo}</span>
                      </td>
                      <td className="col-nombre">
                        <div className="estudiante-name">
                          {est.nombres} {est.apellidos}
                        </div>
                      </td>
                      <td className="col-estado">
                        <div className="estado-buttons" role="radiogroup" aria-label={`Estado de ${est.nombres}`}>
                          {Object.entries(tipoConfig).map(([key, c]) => (
                            <button
                              key={key}
                              type="button"
                              className={`estado-btn ${currentTipo === key ? 'active' : ''}`}
                              style={
                                currentTipo === key
                                  ? { background: c.color, borderColor: c.color, color: '#fff' }
                                  : { borderColor: c.border, color: c.color, background: c.bg }
                              }
                              onClick={() => handleAsistenciaChange(est.id, 'tipo', key)}
                              disabled={isLocked}
                              aria-label={`${c.label} para ${est.nombres}`}
                              aria-pressed={currentTipo === key}
                              role="radio"
                            >
                              {c.icon}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="col-obs">
                        <input
                          type="text"
                          value={formData.observaciones || ''}
                          onChange={(e) =>
                            handleAsistenciaChange(est.id, 'observaciones', e.target.value)
                          }
                          placeholder="Observaciones..."
                          disabled={isLocked}
                          className="obs-input"
                          aria-label={`Observaciones para ${est.nombres}`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Botón de guardar fijo */}
      {selectedCurso && estudiantes.length > 0 && !isLocked && (
        <div className="save-bar">
          <div className="save-info">
            <span className="save-count">{estudiantes.length} estudiantes</span>
            <span className="save-date">📅 {selectedFecha}</span>
          </div>
          <Button
            variant="primary"
            onClick={handleGuardar}
            loading={saving}
            disabled={isLocked}
          >
            💾 Guardar Planilla
          </Button>
        </div>
      )}

    </div>
  );
};

export default PlanillaAsistencias;
