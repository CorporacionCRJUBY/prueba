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

      <style>{`
        .docentes-unificado { padding: 24px 32px; max-width: 1400px; margin: 0 auto; animation: fadeInUp 0.4s ease; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
        .docentes-header { margin-bottom: 20px; }
        .docentes-title { font-size: 28px; font-weight: 800; color: #1e293b; margin: 0; display: flex; align-items: center; gap: 12px; }
        .docentes-subtitle { font-size: 14px; color: #64748b; margin: 6px 0 0; }
        .view-toggle { display: flex; gap: 4px; background: #e2e8f0; border-radius: 12px; padding: 4px; margin-bottom: 20px; width: fit-content; }
        .toggle-btn { padding: 10px 24px; border: none; background: transparent; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; color: #64748b; transition: all 0.25s ease; }
        .toggle-btn.active { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; box-shadow: 0 4px 12px rgba(102,126,234,0.4); }
        .toggle-btn:hover:not(.active) { background: rgba(255,255,255,0.5); color: #475569; }

        /* Lista View */
        .lista-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px; }
        .search-input { position: relative; }
        .search-input input { padding: 10px 14px 10px 36px; border: 2px solid #e2e8f0; border-radius: 10px; font-size: 14px; width: 250px; background: #f8fafc; color: #1e293b; min-height: 44px; }
        .search-input input:focus { outline: none; border-color: #667eea; box-shadow: 0 0 0 3px rgba(102,126,234,0.15); }
        .search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #64748b; }
        .actions { display: flex; gap: 6px; }

        /* Asignación View */
        .asignacion-stats { display: flex; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
        .mini-stat { display: flex; flex-direction: column; align-items: center; background: linear-gradient(135deg, #667eea, #764ba2); padding: 14px 24px; border-radius: 14px; color: #fff; box-shadow: 0 4px 12px rgba(102,126,234,0.3); min-width: 100px; }
        .mini-stat-value { font-size: 26px; font-weight: 800; line-height: 1; }
        .mini-stat-label { font-size: 11px; opacity: 0.85; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.5px; }
        .highlight-green { color: #4ade80; }
        .highlight-red { color: #fca5a5; }
        .highlight-blue { color: #93c5fd; }
        .sub-toggle { display: flex; gap: 4px; background: #e2e8f0; border-radius: 10px; padding: 4px; margin-bottom: 16px; width: fit-content; }
        .sub-toggle-btn { padding: 8px 20px; border: none; background: transparent; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 13px; color: #64748b; transition: all 0.25s ease; }
        .sub-toggle-btn.active { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; box-shadow: 0 3px 8px rgba(102,126,234,0.35); }
        .sub-toggle-btn:hover:not(.active) { background: rgba(255,255,255,0.5); }
        .asignacion-filters { display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; align-items: center; }
        .filter-input, .filter-select { padding: 10px 14px; border: 2px solid #e2e8f0; border-radius: 10px; font-size: 14px; background: #fff; transition: all 0.25s ease; }
        .filter-input { flex: 1; min-width: 200px; }
        .filter-input:focus, .filter-select:focus { outline: none; border-color: #667eea; box-shadow: 0 0 0 4px rgba(102,126,234,0.1); }
        .filter-info { font-size: 14px; color: #64748b; font-weight: 600; white-space: nowrap; }
        .asignacion-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 20px; }
        .curso-card { background: #fff; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); border: 2px solid transparent; transition: all 0.3s ease; animation: cardSlideIn 0.4s ease both; display: flex; flex-direction: column; }
        @keyframes cardSlideIn { from { opacity: 0; transform: translateY(15px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        .curso-card.assigned { border-color: #86efac; }
        .curso-card.unassigned { border-color: #fde68a; }
        .curso-card:hover { transform: translateY(-4px); box-shadow: 0 12px 30px rgba(0,0,0,0.12); }
        .curso-card.assigned:hover { border-color: #4ade80; }
        .curso-card.unassigned:hover { border-color: #fbbf24; }
        .curso-card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
        .curso-codigo { font-size: 11px; font-weight: 700; color: #667eea; background: rgba(102,126,234,0.1); padding: 3px 8px; border-radius: 6px; }
        .curso-nombre { font-size: 17px; font-weight: 700; margin: 8px 0 6px 0; color: #1e293b; }
        .curso-meta { display: flex; gap: 8px; flex-wrap: wrap; }
        .meta-tag { font-size: 11px; padding: 3px 10px; border-radius: 20px; background: #f1f5f9; color: #64748b; font-weight: 600; }
        .meta-tag.tag-active { background: #dcfce7; color: #16a34a; }
        .meta-tag.tag-empty { background: #fee2e2; color: #dc2626; }
        .status-badge { font-size: 11px; padding: 5px 12px; border-radius: 20px; font-weight: 700; white-space: nowrap; }
        .status-assigned { background: #dcfce7; color: #16a34a; }
        .status-pending { background: #fef3c7; color: #d97706; }
        .curso-card-body { flex: 1; margin-bottom: 16px; }
        .docente-display { display: flex; align-items: center; gap: 12px; padding: 12px; background: #f8fafc; border-radius: 12px; }
        .docente-avatar { width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 16px; flex-shrink: 0; }
        .docente-avatar.large { width: 56px; height: 56px; font-size: 20px; border-radius: 16px; }
        .docente-details { flex: 1; min-width: 0; }
        .docente-name { font-weight: 700; font-size: 14px; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .docente-spec { font-size: 12px; color: #94a3b8; margin-top: 2px; }
        .no-docente { display: flex; align-items: center; gap: 10px; color: #94a3b8; font-size: 14px; padding: 12px; }
        .no-docente-icon { font-size: 24px; }
        .docente-select { width: 100%; padding: 12px 14px; border: 2px solid #667eea; border-radius: 10px; font-size: 14px; cursor: pointer; background: #fff; }
        .docente-select:focus { outline: none; box-shadow: 0 0 0 4px rgba(102,126,234,0.15); }
        .curso-card-actions { display: flex; gap: 8px; }
        .action-btn { flex: 1; padding: 10px 16px; border: none; border-radius: 10px; font-weight: 600; font-size: 13px; cursor: pointer; transition: all 0.2s ease; }
        .edit-btn { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; }
        .edit-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(102,126,234,0.4); }
        .save-btn { background: linear-gradient(135deg, #22c55e, #16a34a); color: #fff; }
        .save-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(34,197,94,0.4); }
        .save-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .cancel-btn { background: #f1f5f9; color: #64748b; }
        .cancel-btn:hover:not(:disabled) { background: #e2e8f0; }
        .docentes-lista { display: flex; flex-direction: column; gap: 16px; }
        .docente-row { background: #fff; border-radius: 16px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); animation: cardSlideIn 0.4s ease both; transition: box-shadow 0.3s ease; }
        .docente-row:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.1); }
        .docente-row-header { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
        .docente-row-info { flex: 1; }
        .docente-row-name { font-size: 18px; font-weight: 700; margin: 0 0 6px 0; color: #1e293b; }
        .docente-row-meta { display: flex; gap: 8px; flex-wrap: wrap; }
        .docente-load-bar { width: 120px; height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
        .load-fill { height: 100%; background: linear-gradient(90deg, #667eea, #764ba2); border-radius: 4px; transition: width 0.5s ease; }
        .docente-cursos-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 10px; }
        .mini-curso-card { background: linear-gradient(135deg, #f0f4ff, #f8f4ff); border: 1px solid #c7d2fe; border-radius: 10px; padding: 10px 14px; display: flex; flex-direction: column; gap: 2px; transition: transform 0.2s ease; }
        .mini-curso-card:hover { transform: scale(1.03); }
        .mini-curso-code { font-size: 10px; font-weight: 700; color: #667eea; }
        .mini-curso-name { font-size: 13px; font-weight: 600; color: #1e293b; }
        .mini-curso-grado { font-size: 11px; color: #94a3b8; }
        .no-cursos-msg { color: #94a3b8; font-size: 14px; padding: 12px; background: #f8fafc; border-radius: 10px; text-align: center; }
        .empty-state { grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: #94a3b8; }
        .empty-icon { font-size: 48px; display: block; margin-bottom: 12px; }
        @media (max-width: 768px) {
          .docentes-unificado { padding: 16px; }
          .asignacion-grid { grid-template-columns: 1fr; }
          .asignacion-filters { flex-direction: column; }
          .search-input input { width: 100%; }
        }
      `}</style>
    </div>
  );
};

export default AdminDocentes;
