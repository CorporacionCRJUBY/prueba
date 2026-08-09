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
    T: 'Tardanza',
    FJ: 'Falta Just.',
    FI: 'Falta Injust.',
  };

  const tipoConfig = {
    P: { label: 'Presente', icon: '✅', color: '#10b981', bg: '#ecfdf5', border: '#10b981' },
    T: { label: 'Tardanza', icon: '⏰', color: '#f59e0b', bg: '#fffbeb', border: '#f59e0b' },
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

      <style>{`
        .planilla-page {
          padding: 24px 32px;
          max-width: 1400px;
          margin: 0 auto;
          animation: fadeInUp 0.4s ease;
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Header */
        .planilla-header {
          margin-bottom: 24px;
        }
        .planilla-title {
          font-size: 28px;
          font-weight: 800;
          color: #1e293b;
          margin: 0;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .title-icon {
          font-size: 32px;
          filter: drop-shadow(0 2px 4px rgba(0,0,0,0.1));
        }
        .planilla-subtitle {
          font-size: 14px;
          color: #64748b;
          margin: 6px 0 0;
        }

        /* Controles */
        .planilla-controls {
          display: flex;
          gap: 16px;
          margin-bottom: 20px;
          flex-wrap: wrap;
          background: #fff;
          padding: 20px;
          border-radius: 14px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.06);
        }
        .control-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
          flex: 1;
          min-width: 200px;
        }
        .control-label {
          font-size: 12px;
          font-weight: 700;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .label-icon { font-size: 14px; }
        .custom-select-wrapper {
          position: relative;
        }
        .custom-select, .custom-date-input, .custom-search-input {
          width: 100%;
          padding: 10px 14px;
          border: 2px solid #e2e8f0;
          border-radius: 10px;
          font-size: 14px;
          background: #f8fafc;
          color: #1e293b;
          transition: all 0.2s ease;
          min-height: 44px;
          box-sizing: border-box;
        }
        .custom-select:focus, .custom-date-input:focus, .custom-search-input:focus {
          outline: none;
          border-color: #3b82f6;
          background: #fff;
          box-shadow: 0 0 0 3px rgba(59,130,246,0.15);
        }
        .select-arrow {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 10px;
          color: #64748b;
          pointer-events: none;
        }

        /* Panel de estadísticas */
        .stats-panel {
          display: flex;
          gap: 12px;
          margin-bottom: 16px;
          flex-wrap: wrap;
        }
        .stat-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 20px;
          background: #fff;
          border-radius: 12px;
          border-left: 4px solid #e2e8f0;
          box-shadow: 0 2px 6px rgba(0,0,0,0.05);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          flex: 1;
          min-width: 140px;
        }
        .stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .stat-total {
          border-left-color: #6366f1;
          background: linear-gradient(135deg, #eef2ff 0%, #fff 100%);
        }
        .stat-icon {
          font-size: 28px;
        }
        .stat-info {
          display: flex;
          flex-direction: column;
        }
        .stat-value {
          font-size: 24px;
          font-weight: 800;
          line-height: 1;
        }
        .stat-label {
          font-size: 11px;
          color: #64748b;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        /* Acciones rápidas */
        .quick-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 16px;
          flex-wrap: wrap;
          padding: 12px 16px;
          background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
          border-radius: 12px;
        }
        .quick-label {
          font-size: 13px;
          font-weight: 700;
          color: #475569;
        }
        .quick-btn {
          padding: 6px 14px;
          border: 2px solid;
          border-radius: 20px;
          background: #fff;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .quick-btn:hover {
          transform: scale(1.05);
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        }

        /* Aviso de bloqueo */
        .lock-notice {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 14px 20px;
          background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
          border-radius: 12px;
          margin-bottom: 16px;
          color: #92400e;
          font-weight: 600;
          font-size: 14px;
        }
        .lock-icon { font-size: 20px; }

        /* Tabla de planilla */
        .planilla-table-container {
          background: #fff;
          border-radius: 14px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.08);
          overflow: hidden;
        }
        .planilla-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
        }
        .planilla-table thead {
          background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
        }
        .planilla-table th {
          padding: 14px 16px;
          text-align: left;
          color: #fff;
          font-weight: 700;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .col-num { width: 50px; text-align: center; }
        .col-codigo { width: 120px; }
        .col-estado { width: 240px; }
        .col-obs { min-width: 200px; }
        .planilla-row {
          border-left: 4px solid #e2e8f0;
          transition: background 0.15s ease;
        }
        .planilla-row:hover {
          background: #f8fafc;
        }
        .planilla-table td {
          padding: 12px 16px;
          border-bottom: 1px solid #f1f5f9;
          vertical-align: middle;
        }
        .col-num {
          text-align: center;
          color: #94a3b8;
          font-weight: 600;
        }
        .codigo-badge {
          display: inline-block;
          padding: 3px 10px;
          background: #f1f5f9;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
          color: #475569;
          font-family: 'JetBrains Mono', monospace;
        }
        .estudiante-name {
          font-weight: 600;
          color: #1e293b;
        }

        /* Botones de estado */
        .estado-buttons {
          display: flex;
          gap: 6px;
        }
        .estado-btn {
          width: 38px;
          height: 38px;
          border: 2px solid;
          border-radius: 10px;
          font-size: 16px;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
        }
        .estado-btn:hover:not(:disabled) {
          transform: scale(1.1);
        }
        .estado-btn.active {
          transform: scale(1.05);
          box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        }
        .estado-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .obs-input {
          width: 100%;
          padding: 8px 12px;
          border: 1.5px solid #e2e8f0;
          border-radius: 8px;
          font-size: 13px;
          background: #f8fafc;
          color: #1e293b;
          transition: all 0.2s ease;
          box-sizing: border-box;
        }
        .obs-input:focus {
          outline: none;
          border-color: #3b82f6;
          background: #fff;
          box-shadow: 0 0 0 3px rgba(59,130,246,0.1);
        }
        .obs-input:disabled {
          opacity: 0.6;
        }

        /* Empty state */
        .empty-planilla {
          text-align: center;
          padding: 60px 20px;
          color: #94a3b8;
        }
        .empty-icon {
          font-size: 48px;
          display: block;
          margin-bottom: 12px;
        }

        /* Barra de guardar */
        .save-bar {
          position: sticky;
          bottom: 0;
          left: 0;
          right: 0;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
          border-radius: 14px;
          margin-top: 16px;
          box-shadow: 0 -4px 20px rgba(0,0,0,0.15);
        }
        .save-info {
          display: flex;
          gap: 20px;
          color: #cbd5e1;
          font-size: 14px;
        }
        .save-count {
          font-weight: 700;
          color: #fff;
        }

        /* Responsive */
        @media (max-width: 768px) {
          .planilla-page { padding: 16px; }
          .planilla-controls { flex-direction: column; }
          .stats-panel { flex-direction: column; }
          .stat-card { min-width: auto; }
          .planilla-table { font-size: 12px; }
          .col-codigo, .col-obs { display: none; }
          .estado-buttons { flex-wrap: wrap; }
          .save-bar { flex-direction: column; gap: 12px; }
        }
      `}</style>
    </div>
  );
};

export default PlanillaAsistencias;
