/**
 * ============================================
 * ADMIN ASIGNACION DOCENTES - Planilla de asignación de docentes a grupos
 * ============================================
 * Vista dinámica para asignar docentes a cursos/grupos para calificación
 * Permite ver todos los cursos, filtrar por grado, asignar docentes,
 * y visualizar la carga académica de cada docente
 * ============================================
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { docentesApi, cursosApi } from '../../api';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const AsignacionDocentes = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cursos, setCursos] = useState([]);
  const [docentes, setDocentes] = useState([]);
  const [filterGrado, setFilterGrado] = useState('');
  const [filterText, setFilterText] = useState('');
  const [viewMode, setViewMode] = useState('cursos'); // 'cursos' | 'docentes'
  const [editingId, setEditingId] = useState(null);
  const [tempDocenteId, setTempDocenteId] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Cargar datos
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [cursosRes, docentesRes] = await Promise.all([
          cursosApi.getAll(),
          docentesApi.getAll(),
        ]);
        setCursos(cursosRes.data?.data || cursosRes.data || []);
        setDocentes(docentesRes.data?.data || docentesRes.data || []);
      } catch (err) {
        console.error('Error cargando datos:', err);
        toast.error('Error al cargar los datos');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [refreshKey]);

  // Grados únicos extraídos de los cursos
  const grados = useMemo(() => {
    const gradosMap = {};
    cursos.forEach(c => {
      if (c.grado_nombre && !gradosMap[c.grado_nombre]) {
        gradosMap[c.grado_nombre] = c.grado_id;
      }
    });
    return Object.entries(gradosMap).map(([nombre, id]) => ({ nombre, id }));
  }, [cursos]);

  // Filtrar cursos
  const filteredCursos = useMemo(() => {
    return cursos.filter(c => {
      if (filterGrado && c.grado_id != filterGrado) return false;
      if (filterText) {
        const txt = filterText.toLowerCase();
        const matchCurso = (c.nombre || '').toLowerCase().includes(txt) || (c.codigo || '').toLowerCase().includes(txt);
        const matchDocente = `${c.docente_nombres || ''} ${c.docente_apellidos || ''}`.toLowerCase().includes(txt);
        if (!matchCurso && !matchDocente) return false;
      }
      return true;
    });
  }, [cursos, filterGrado, filterText]);

  // Agrupar cursos por docente para vista de docentes
  const docentesConCursos = useMemo(() => {
    return docentes.map(d => {
      const cursosAsignados = cursos.filter(c => c.docente_id === d.id);
      return { ...d, cursos: cursosAsignados, totalCursos: cursosAsignados.length };
    }).sort((a, b) => b.totalCursos - a.totalCursos);
  }, [docentes, cursos]);

  // Estadísticas
  const stats = useMemo(() => {
    const totalCursos = cursos.length;
    const asignados = cursos.filter(c => c.docente_id).length;
    const sinAsignar = totalCursos - asignados;
    const docentesConCarga = docentesConCursos.filter(d => d.totalCursos > 0).length;
    return { totalCursos, asignados, sinAsignar, docentesConCarga };
  }, [cursos, docentesConCursos]);

  // Asignar docente a curso
  const handleAssign = useCallback(async (cursoId, docenteId) => {
    try {
      setSaving(true);
      const curso = cursos.find(c => c.id === cursoId);
      await cursosApi.update(cursoId, {
        ...curso,
        docente_id: docenteId || null,
      });
      toast.success(docenteId ? 'Docente asignado correctamente' : 'Docente removido del curso');
      setEditingId(null);
      setRefreshKey(k => k + 1);
    } catch (err) {
      console.error('Error asignando docente:', err);
      toast.error('Error al asignar el docente');
    } finally {
      setSaving(false);
    }
  }, [cursos]);

  const handleEdit = (curso) => {
    setEditingId(curso.id);
    setTempDocenteId(curso.docente_id || '');
  };

  const handleCancel = () => {
    setEditingId(null);
    setTempDocenteId('');
  };

  const handleSave = (cursoId) => {
    handleAssign(cursoId, tempDocenteId);
  };

  const getDocenteNombre = (curso) => {
    if (!curso.docente_id) return null;
    const d = docentes.find(doc => doc.id === curso.docente_id);
    if (!d) return 'Docente no encontrado';
    return `${d.nombres} ${d.apellidos}`;
  };

  const getDocenteEspecialidad = (curso) => {
    if (!curso.docente_id) return null;
    const d = docentes.find(doc => doc.id === curso.docente_id);
    return d?.especialidad || '';
  };

  if (loading) {
    return (
      <div className="asignacion-page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <Spinner />
      </div>
    );
  }

  return (
    <div className="asignacion-page">
      {/* Header dinámico */}
      <div className="asignacion-header">
        <div className="header-content">
          <h1 className="header-title">
            <span className="header-icon">👨‍🏫</span>
            Asignación de Docentes a Grupos
          </h1>
          <p className="header-subtitle">
            Asigna docentes a los cursos para la calificación de notas
          </p>
        </div>
        <div className="header-stats">
          <div className="mini-stat">
            <span className="mini-stat-value">{stats.totalCursos}</span>
            <span className="mini-stat-label">Cursos</span>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-value highlight-green">{stats.asignados}</span>
            <span className="mini-stat-label">Asignados</span>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-value highlight-red">{stats.sinAsignar}</span>
            <span className="mini-stat-label">Sin Asignar</span>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-value highlight-blue">{stats.docentesConCarga}</span>
            <span className="mini-stat-label">Doc. Activos</span>
          </div>
        </div>
      </div>

      {/* Toggle de vista */}
      <div className="view-toggle">
        <button
          className={`toggle-btn ${viewMode === 'cursos' ? 'active' : ''}`}
          onClick={() => setViewMode('cursos')}
        >
          📋 Por Cursos
        </button>
        <button
          className={`toggle-btn ${viewMode === 'docentes' ? 'active' : ''}`}
          onClick={() => setViewMode('docentes')}
        >
          👥 Por Docentes
        </button>
      </div>

      {/* Filtros */}
      <div className="asignacion-filters">
        <div className="filter-group">
          <input
            type="text"
            placeholder="🔍 Buscar curso o docente..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="filter-input"
          />
        </div>
        {viewMode === 'cursos' && (
          <div className="filter-group">
            <select
              value={filterGrado}
              onChange={(e) => setFilterGrado(e.target.value)}
              className="filter-select"
            >
              <option value="">Todos los grados</option>
              {grados.map(g => (
                <option key={g.id} value={g.id}>{g.nombre}</option>
              ))}
            </select>
          </div>
        )}
        <div className="filter-info">
          {viewMode === 'cursos'
            ? `${filteredCursos.length} curso(s)`
            : `${docentesConCursos.length} docente(s)`}
        </div>
      </div>

      {/* Vista por Cursos */}
      {viewMode === 'cursos' && (
        <div className="asignacion-grid">
          {filteredCursos.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">📭</span>
              <p>No se encontraron cursos con los filtros aplicados</p>
            </div>
          ) : (
            filteredCursos.map((curso, index) => {
              const isEditing = editingId === curso.id;
              const hasDocente = !!curso.docente_id;
              return (
                <div
                  key={curso.id}
                  className={`curso-card ${hasDocente ? 'assigned' : 'unassigned'}`}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="curso-card-header">
                    <div className="curso-info">
                      <span className="curso-codigo">{curso.codigo}</span>
                      <h3 className="curso-nombre">{curso.nombre}</h3>
                      <div className="curso-meta">
                        <span className="meta-tag">{curso.grado_nombre || 'Sin grado'}</span>
                        <span className="meta-tag">{curso.horas_semanales || 0} hrs/sem</span>
                      </div>
                    </div>
                    <div className={`status-badge ${hasDocente ? 'status-assigned' : 'status-pending'}`}>
                      {hasDocente ? '✓ Asignado' : '⚠ Sin docente'}
                    </div>
                  </div>

                  <div className="curso-card-body">
                    {!isEditing ? (
                      <div className="docente-display">
                        {hasDocente ? (
                          <>
                            <div className="docente-avatar">
                              {(curso.docente_nombres || '?').charAt(0)}
                              {(curso.docente_apellidos || '?').charAt(0)}
                            </div>
                            <div className="docente-details">
                              <div className="docente-name">{getDocenteNombre(curso)}</div>
                              <div className="docente-spec">{getDocenteEspecialidad(curso) || 'Especialidad no registrada'}</div>
                            </div>
                          </>
                        ) : (
                          <div className="no-docente">
                            <span className="no-docente-icon">👤</span>
                            <span>Sin docente asignado</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="docente-edit">
                        <select
                          value={tempDocenteId}
                          onChange={(e) => setTempDocenteId(e.target.value)}
                          className="docente-select"
                          disabled={saving}
                        >
                          <option value="">-- Sin docente --</option>
                          {docentes.map(d => (
                            <option key={d.id} value={d.id}>
                              {d.nombres} {d.apellidos} {d.especialidad ? `(${d.especialidad})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="curso-card-actions">
                    {!isEditing ? (
                      <button
                        className="action-btn edit-btn"
                        onClick={() => handleEdit(curso)}
                      >
                        ✏️ {hasDocente ? 'Cambiar' : 'Asignar'}
                      </button>
                    ) : (
                      <>
                        <button
                          className="action-btn save-btn"
                          onClick={() => handleSave(curso.id)}
                          disabled={saving}
                        >
                          {saving ? '⏳ Guardando...' : '💾 Guardar'}
                        </button>
                        <button
                          className="action-btn cancel-btn"
                          onClick={handleCancel}
                          disabled={saving}
                        >
                          ✕ Cancelar
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Vista por Docentes */}
      {viewMode === 'docentes' && (
        <div className="docentes-lista">
          {docentesConCursos.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">📭</span>
              <p>No hay docentes registrados</p>
            </div>
          ) : (
            docentesConCursos
              .filter(d => !filterText || `${d.nombres} ${d.apellidos}`.toLowerCase().includes(filterText.toLowerCase()))
              .map((docente, index) => (
              <div
                key={docente.id}
                className="docente-row"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                <div className="docente-row-header">
                  <div className="docente-avatar large">
                    {(docente.nombres || '?').charAt(0)}
                    {(docente.apellidos || '?').charAt(0)}
                  </div>
                  <div className="docente-row-info">
                    <h3 className="docente-row-name">{docente.nombres} {docente.apellidos}</h3>
                    <div className="docente-row-meta">
                      <span className="meta-tag">{docente.codigo}</span>
                      <span className="meta-tag">{docente.especialidad || 'Sin especialidad'}</span>
                      <span className={`meta-tag ${docente.totalCursos > 0 ? 'tag-active' : 'tag-empty'}`}>
                        {docente.totalCursos} curso(s)
                      </span>
                    </div>
                  </div>
                  <div className="docente-load-bar">
                    <div
                      className="load-fill"
                      style={{ width: `${Math.min(docente.totalCursos * 20, 100)}%` }}
                    />
                  </div>
                </div>
                {docente.cursos.length > 0 ? (
                  <div className="docente-cursos-grid">
                    {docente.cursos.map(c => (
                      <div key={c.id} className="mini-curso-card">
                        <span className="mini-curso-code">{c.codigo}</span>
                        <span className="mini-curso-name">{c.nombre}</span>
                        <span className="mini-curso-grado">{c.grado_nombre}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="no-cursos-msg">
                    Sin cursos asignados — asigna cursos en la vista "Por Cursos"
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

    </div>
  );
};

export default AsignacionDocentes;
