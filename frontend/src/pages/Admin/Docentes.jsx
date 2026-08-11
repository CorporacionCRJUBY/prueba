/**
 * ============================================
 * ADMIN DOCENTES - Módulo unificado
 * ============================================
 * Combina Lista de Docentes (CRUD) y Asignación de Docentes a cursos
 * ============================================
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { docentesApi, cursosApi } from '../../api';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import DocenteForm from '../../components/features/docentes/DocenteForm';
import toast from 'react-hot-toast';

/* ==================== VISTA LISTA (CRUD) ==================== */
const ListaView = () => {
  const navigate = useNavigate();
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
    } finally { setLoading(false); }
  };

  useEffect(() => { loadDocentes(); }, [searchTerm]);

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de eliminar este docente?')) {
      try {
        await docentesApi.delete(id);
        toast.success('Docente eliminado exitosamente');
        loadDocentes();
      } catch (error) { toast.error('Error al eliminar docente'); }
    }
  };

  const columns = [
    { key: 'codigo', label: 'Código' },
    { key: 'nombres', label: 'Nombres' },
    { key: 'apellidos', label: 'Apellidos' },
    { key: 'especialidad', label: 'Especialidad' },
    { key: 'cursos_asignados', label: 'Cursos' },
    { key: 'estado', label: 'Estado', render: (value) => (
      <span className={`badge ${value === 'ACTIVO' ? 'badge-success' : 'badge-danger'}`}>{value || 'ACTIVO'}</span>
    )},
    { key: 'actions', label: 'Acciones', render: (_, row) => (
      <div className="actions">
        <Button variant="secondary" size="sm" onClick={() => navigate(`/admin/docentes/${row.id}`)} aria-label="Ver perfil del docente">👁️</Button>
        <Button variant="primary" size="sm" onClick={() => { setSelectedDocente(row); setShowModal(true); }} aria-label="Editar docente">✏️</Button>
        <Button variant="danger" size="sm" onClick={() => handleDelete(row.id)} aria-label="Eliminar docente">🗑️</Button>
      </div>
    )}
  ];

  return (
    <div className="lista-view">
      <div className="lista-header">
        <div className="search-input">
          <span className="search-icon" aria-hidden="true">🔍</span>
          <input type="text" placeholder="Buscar docente..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} aria-label="Buscar docentes" />
        </div>
        <Button variant="primary" onClick={() => { setSelectedDocente(null); setShowModal(true); }}>➕ Nuevo Docente</Button>
      </div>
      <Table columns={columns} data={docentes} loading={loading} emptyMessage="No hay docentes registrados" caption="Listado de docentes" />
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={selectedDocente ? 'Editar Docente' : 'Nuevo Docente'} size="lg">
        <DocenteForm initialData={selectedDocente} onSuccess={() => { setShowModal(false); loadDocentes(); }} onCancel={() => setShowModal(false)} />
      </Modal>
    </div>
  );
};

/* ==================== VISTA ASIGNACIÓN ==================== */
const AsignacionView = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cursos, setCursos] = useState([]);
  const [docentes, setDocentes] = useState([]);
  const [filterGrado, setFilterGrado] = useState('');
  const [filterText, setFilterText] = useState('');
  const [viewMode, setViewMode] = useState('cursos');
  const [editingId, setEditingId] = useState(null);
  const [tempDocenteId, setTempDocenteId] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [cursosRes, docentesRes] = await Promise.all([cursosApi.getAll(), docentesApi.getAll()]);
        setCursos(cursosRes.data?.data || cursosRes.data || []);
        setDocentes(docentesRes.data?.data || docentesRes.data || []);
      } catch (err) { toast.error('Error al cargar los datos'); }
      finally { setLoading(false); }
    };
    loadData();
  }, [refreshKey]);

  const grados = useMemo(() => {
    const m = {};
    cursos.forEach(c => { if (c.grado_nombre && !m[c.grado_nombre]) m[c.grado_nombre] = c.grado_id; });
    return Object.entries(m).map(([nombre, id]) => ({ nombre, id }));
  }, [cursos]);

  const filteredCursos = useMemo(() => {
    return cursos.filter(c => {
      if (filterGrado && c.grado_id != filterGrado) return false;
      if (filterText) {
        const txt = filterText.toLowerCase();
        const mCurso = (c.nombre || '').toLowerCase().includes(txt) || (c.codigo || '').toLowerCase().includes(txt);
        const mDoc = `${c.docente_nombres || ''} ${c.docente_apellidos || ''}`.toLowerCase().includes(txt);
        if (!mCurso && !mDoc) return false;
      }
      return true;
    });
  }, [cursos, filterGrado, filterText]);

  const docentesConCursos = useMemo(() => {
    return docentes.map(d => {
      const ca = cursos.filter(c => c.docente_id === d.id);
      return { ...d, cursos: ca, totalCursos: ca.length };
    }).sort((a, b) => b.totalCursos - a.totalCursos);
  }, [docentes, cursos]);

  const stats = useMemo(() => ({
    totalCursos: cursos.length,
    asignados: cursos.filter(c => c.docente_id).length,
    sinAsignar: cursos.length - cursos.filter(c => c.docente_id).length,
    docentesConCarga: docentesConCursos.filter(d => d.totalCursos > 0).length,
  }), [cursos, docentesConCursos]);

  const handleAssign = useCallback(async (cursoId, docenteId) => {
    try {
      setSaving(true);
      const curso = cursos.find(c => c.id === cursoId);
      await cursosApi.update(cursoId, { ...curso, docente_id: docenteId || null });
      toast.success(docenteId ? 'Docente asignado correctamente' : 'Docente removido del curso');
      setEditingId(null);
      setRefreshKey(k => k + 1);
    } catch (err) { toast.error('Error al asignar el docente'); }
    finally { setSaving(false); }
  }, [cursos]);

  const handleEdit = (curso) => { setEditingId(curso.id); setTempDocenteId(curso.docente_id || ''); };
  const handleCancel = () => { setEditingId(null); setTempDocenteId(''); };
  const handleSave = (cursoId) => handleAssign(cursoId, tempDocenteId);

  const getDocenteNombre = (curso) => {
    if (!curso.docente_id) return null;
    const d = docentes.find(doc => doc.id === curso.docente_id);
    return d ? `${d.nombres} ${d.apellidos}` : 'Docente no encontrado';
  };
  const getDocenteEspecialidad = (curso) => {
    if (!curso.docente_id) return null;
    const d = docentes.find(doc => doc.id === curso.docente_id);
    return d?.especialidad || '';
  };

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}><Spinner /></div>;
  }

  return (
    <div className="asignacion-view">
      <div className="asignacion-stats">
        <div className="mini-stat"><span className="mini-stat-value">{stats.totalCursos}</span><span className="mini-stat-label">Cursos</span></div>
        <div className="mini-stat"><span className="mini-stat-value highlight-green">{stats.asignados}</span><span className="mini-stat-label">Asignados</span></div>
        <div className="mini-stat"><span className="mini-stat-value highlight-red">{stats.sinAsignar}</span><span className="mini-stat-label">Sin Asignar</span></div>
        <div className="mini-stat"><span className="mini-stat-value highlight-blue">{stats.docentesConCarga}</span><span className="mini-stat-label">Doc. Activos</span></div>
      </div>

      <div className="sub-toggle">
        <button className={`sub-toggle-btn ${viewMode === 'cursos' ? 'active' : ''}`} onClick={() => setViewMode('cursos')}>📋 Por Cursos</button>
        <button className={`sub-toggle-btn ${viewMode === 'docentes' ? 'active' : ''}`} onClick={() => setViewMode('docentes')}>👥 Por Docentes</button>
      </div>

      <div className="asignacion-filters">
        <input type="text" placeholder="🔍 Buscar curso o docente..." value={filterText} onChange={(e) => setFilterText(e.target.value)} className="filter-input" />
        {viewMode === 'cursos' && (
          <select value={filterGrado} onChange={(e) => setFilterGrado(e.target.value)} className="filter-select">
            <option value="">Todos los grados</option>
            {grados.map(g => <option key={g.id} value={g.id}>{g.nombre}</option>)}
          </select>
        )}
        <div className="filter-info">{viewMode === 'cursos' ? `${filteredCursos.length} curso(s)` : `${docentesConCursos.length} docente(s)`}</div>
      </div>

      {viewMode === 'cursos' && (
        <div className="asignacion-grid">
          {filteredCursos.length === 0 ? (
            <div className="empty-state"><span className="empty-icon">📭</span><p>No se encontraron cursos con los filtros aplicados</p></div>
          ) : filteredCursos.map((curso, index) => {
            const isEditing = editingId === curso.id;
            const hasDocente = !!curso.docente_id;
            return (
              <div key={curso.id} className={`curso-card ${hasDocente ? 'assigned' : 'unassigned'}`} style={{ animationDelay: `${index * 0.05}s` }}>
                <div className="curso-card-header">
                  <div className="curso-info">
                    <span className="curso-codigo">{curso.codigo}</span>
                    <h3 className="curso-nombre">{curso.nombre}</h3>
                    <div className="curso-meta">
                      <span className="meta-tag">{curso.grado_nombre || 'Sin grado'}</span>
                      <span className="meta-tag">{curso.horas_semanales || 0} hrs/sem</span>
                    </div>
                  </div>
                  <div className={`status-badge ${hasDocente ? 'status-assigned' : 'status-pending'}`}>{hasDocente ? '✓ Asignado' : '⚠ Sin docente'}</div>
                </div>
                <div className="curso-card-body">
                  {!isEditing ? (
                    <div className="docente-display">
                      {hasDocente ? (
                        <>
                          <div className="docente-avatar">{(curso.docente_nombres || '?').charAt(0)}{(curso.docente_apellidos || '?').charAt(0)}</div>
                          <div className="docente-details">
                            <div className="docente-name">{getDocenteNombre(curso)}</div>
                            <div className="docente-spec">{getDocenteEspecialidad(curso) || 'Especialidad no registrada'}</div>
                          </div>
                        </>
                      ) : (
                        <div className="no-docente"><span className="no-docente-icon">👤</span><span>Sin docente asignado</span></div>
                      )}
                    </div>
                  ) : (
                    <select value={tempDocenteId} onChange={(e) => setTempDocenteId(e.target.value)} className="docente-select" disabled={saving}>
                      <option value="">-- Sin docente --</option>
                      {docentes.map(d => <option key={d.id} value={d.id}>{d.nombres} {d.apellidos} {d.especialidad ? `(${d.especialidad})` : ''}</option>)}
                    </select>
                  )}
                </div>
                <div className="curso-card-actions">
                  {!isEditing ? (
                    <button className="action-btn edit-btn" onClick={() => handleEdit(curso)}>✏️ {hasDocente ? 'Cambiar' : 'Asignar'}</button>
                  ) : (
                    <>
                      <button className="action-btn save-btn" onClick={() => handleSave(curso.id)} disabled={saving}>{saving ? '⏳ Guardando...' : '💾 Guardar'}</button>
                      <button className="action-btn cancel-btn" onClick={handleCancel} disabled={saving}>✕ Cancelar</button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'docentes' && (
        <div className="docentes-lista">
          {docentesConCursos.length === 0 ? (
            <div className="empty-state"><span className="empty-icon">📭</span><p>No hay docentes registrados</p></div>
          ) : docentesConCursos.filter(d => !filterText || `${d.nombres} ${d.apellidos}`.toLowerCase().includes(filterText.toLowerCase())).map((docente, index) => (
            <div key={docente.id} className="docente-row" style={{ animationDelay: `${index * 0.05}s` }}>
              <div className="docente-row-header">
                <div className="docente-avatar large">{(docente.nombres || '?').charAt(0)}{(docente.apellidos || '?').charAt(0)}</div>
                <div className="docente-row-info">
                  <h3 className="docente-row-name">{docente.nombres} {docente.apellidos}</h3>
                  <div className="docente-row-meta">
                    <span className="meta-tag">{docente.codigo}</span>
                    <span className="meta-tag">{docente.especialidad || 'Sin especialidad'}</span>
                    <span className={`meta-tag ${docente.totalCursos > 0 ? 'tag-active' : 'tag-empty'}`}>{docente.totalCursos} curso(s)</span>
                  </div>
                </div>
                <div className="docente-load-bar"><div className="load-fill" style={{ width: `${Math.min(docente.totalCursos * 20, 100)}%` }} /></div>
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
                <div className="no-cursos-msg">Sin cursos asignados — asigna cursos en la vista "Por Cursos"</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ==================== COMPONENTE PRINCIPAL ==================== */
const AdminDocentes = () => {
  const [activeTab, setActiveTab] = useState('lista');

  return (
    <div className="docentes-unificado fade-in">
      <div className="docentes-header">
        <div className="docentes-header-info">
          <h1 className="docentes-title"><span className="title-icon">👨‍🏫</span> Docentes</h1>
          <p className="docentes-subtitle">Gestión de docentes y asignación a cursos</p>
        </div>
      </div>

      <div className="view-toggle">
        <button className={`toggle-btn ${activeTab === 'lista' ? 'active' : ''}`} onClick={() => setActiveTab('lista')}>📋 Lista de Docentes</button>
        <button className={`toggle-btn ${activeTab === 'asignacion' ? 'active' : ''}`} onClick={() => setActiveTab('asignacion')}>🎯 Asignación a Cursos</button>
      </div>

      {activeTab === 'lista' ? <ListaView /> : <AsignacionView />}

    </div>
  );
};

export default AdminDocentes;
