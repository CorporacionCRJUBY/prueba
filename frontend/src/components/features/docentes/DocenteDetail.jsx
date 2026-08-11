/**
 * ============================================
 * DOCENTE DETAIL - Perfil completo del docente
 * ============================================
 * Muestra información personal, contacto, documentación,
 * cursos asignados, usuario vinculado, y asistencias
 * registradas con control de ventana temporal.
 * ============================================
 */

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { docentesApi } from '../../../api';
import Card from '../../common/Card';
import Button from '../../common/Button';
import Spinner from '../../common/Spinner';
import PhotoUpload from '../../common/PhotoUpload';
import { useI18n } from '../../../i18n/I18nContext';
import toast from 'react-hot-toast';

const DocenteDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [docente, setDocente] = useState(null);
  const [cursos, setCursos] = useState([]);
  const [linkedUser, setLinkedUser] = useState(null);
  const [asistencias, setAsistencias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('info');

  const loadDocente = useCallback(async () => {
    try {
      setLoading(true);
      const [profileRes, cursosRes] = await Promise.all([
        docentesApi.getProfile(id),
        docentesApi.getCursos(id),
      ]);
      const profileData = profileRes.data;
      setDocente(profileData.docente);
      setLinkedUser(profileData.usuario);
      setAsistencias(profileData.asistencias_registradas || []);
      setCursos(cursosRes.data || []);
    } catch (error) {
      toast.error('Error al cargar el perfil del docente');
      navigate('/admin/docentes');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    loadDocente();
  }, [loadDocente]);

  if (loading) {
    return <Spinner label={t('common.loading')} />;
  }

  if (!docente) {
    return <div role="alert">Docente no encontrado</div>;
  }

  const handleFotoUpload = async (base64) => {
    try {
      const response = await docentesApi.uploadFoto(docente.id, base64);
      setDocente((prev) => ({ ...prev, foto_url: response.data?.foto_url || base64 }));
      toast.success('Foto actualizada');
    } catch (error) {
      toast.error('Error al subir foto');
    }
  };

  const iniciales = `${docente.nombres?.[0] || ''}${docente.apellidos?.[0] || ''}`.toUpperCase();

  const asistenciaTipoLabel = (tipo) => {
    const labels = { P: 'Presente', A: 'Ausente Justificado', U: 'Ausente Injustificado', E: 'Excusado', T: 'Tardía', O: 'Online' };
    return labels[tipo] || tipo;
  };

  const asistenciaTipoColor = (tipo) => {
    const colors = { P: 'badge-success', A: 'badge-warning', U: 'badge-danger', E: 'badge-warning', T: 'badge-warning', O: 'badge-info' };
    return colors[tipo] || 'badge-secondary';
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
          <PhotoUpload
            fotoUrl={docente.foto_url}
            iniciales={iniciales || '👤'}
            onUpload={handleFotoUpload}
            size={72}
            ariaLabel={`Foto de perfil de ${docente.nombres} ${docente.apellidos}`}
          />
          <div>
            <h1 className="page-title">
              {docente.nombres} {docente.apellidos}
              <small>Código: {docente.codigo}</small>
            </h1>
            {docente.sucursal_nombre && (
              <span className="badge badge-info" style={{ marginTop: '4px' }}>
                📍 {docente.sucursal_nombre} — {docente.sucursal_zona}
              </span>
            )}
          </div>
        </div>
        <div className="page-actions">
          <Button variant="secondary" onClick={() => navigate('/admin/docentes')}>
            ← {t('common.back') || 'Volver'}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-4)', flexWrap: 'wrap' }}>
        <Button variant={activeTab === 'info' ? 'primary' : 'secondary'} size="sm" onClick={() => setActiveTab('info')}>
          👤 Información
        </Button>
        <Button variant={activeTab === 'cursos' ? 'primary' : 'secondary'} size="sm" onClick={() => setActiveTab('cursos')}>
          📚 Cursos ({cursos.length})
        </Button>
        <Button variant={activeTab === 'asistencias' ? 'primary' : 'secondary'} size="sm" onClick={() => setActiveTab('asistencias')}>
          ✅ Asistencias ({asistencias.length})
        </Button>
        {linkedUser && (
          <Button variant={activeTab === 'usuario' ? 'primary' : 'secondary'} size="sm" onClick={() => setActiveTab('usuario')}>
            🔐 Usuario Vinculado
          </Button>
        )}
      </div>

      {/* Tab: Información */}
      {activeTab === 'info' && (
        <div className="docente-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--spacing-3)' }}>
          <Card title="Información Personal">
            <div className="info-grid">
              <div><strong>Nombres:</strong> {docente.nombres}</div>
              <div><strong>Apellidos:</strong> {docente.apellidos}</div>
              <div><strong>Fecha de Nacimiento:</strong> {docente.fecha_nacimiento || 'No registrada'}</div>
              <div><strong>Especialidad:</strong> {docente.especialidad || 'No especificada'}</div>
              <div>
                <strong>Estado:</strong>{' '}
                <span className={`badge ${docente.estado === 'ACTIVO' ? 'badge-success' : 'badge-danger'}`}>
                  {docente.estado || 'ACTIVO'}
                </span>
              </div>
            </div>
          </Card>

          <Card title="Información de Contacto">
            <div className="info-grid">
              <div><strong>Teléfono:</strong> {docente.telefono || 'No registrado'}</div>
              <div><strong>Email:</strong> {docente.email || 'No registrado'}</div>
              <div><strong>Dirección:</strong> {docente.direccion || 'No registrada'}</div>
            </div>
          </Card>

          <Card title="Documentación">
            <div className="info-grid">
              <div><strong>Tipo de Documento:</strong> {docente.tipo_documento || 'DNI'}</div>
              <div><strong>Número de Documento:</strong> {docente.numero_documento}</div>
              <div><strong>Fecha de Ingreso:</strong> {docente.fecha_ingreso || 'No registrada'}</div>
            </div>
          </Card>

          <Card title="Resumen">
            <div className="info-grid">
              <div><strong>Cursos asignados:</strong> {cursos.length}</div>
              <div><strong>Asistencias registradas:</strong> {asistencias.length}</div>
              {docente.cursos_asignados !== undefined && (
                <div><strong>Total cursos (sistema):</strong> {docente.cursos_asignados}</div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Tab: Cursos */}
      {activeTab === 'cursos' && (
        <Card title="Cursos Asignados" subtitle="Expediente académico del docente">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Curso</th>
                  <th>Grado</th>
                  <th>Horas semanales</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {cursos.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '20px' }}>
                      Sin cursos asignados
                    </td>
                  </tr>
                ) : (
                  cursos.map((curso) => (
                    <tr key={curso.id}>
                      <td>{curso.codigo}</td>
                      <td>{curso.nombre}</td>
                      <td>{curso.grado_nombre || 'Sin asignar'}</td>
                      <td>{curso.horas_semanales}</td>
                      <td>
                        <span className={`badge ${curso.activo ? 'badge-success' : 'badge-danger'}`}>
                          {curso.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab: Asistencias registradas */}
      {activeTab === 'asistencias' && (
        <Card title="Asistencias Registradas" subtitle="Historial de registros de asistencia por este docente">
          <div style={{ marginBottom: 'var(--spacing-3)', padding: 'var(--spacing-2)', background: 'var(--warning-light)', borderRadius: 'var(--radius-md)', fontSize: '0.85em' }}>
            ⏰ <strong>Control de ventana temporal:</strong> Los docentes pueden modificar/eliminar asistencias
            dentro de las 24 horas posteriores al registro. Pasado este tiempo, solo un Administrador o Superadmin puede hacer cambios.
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Estudiante</th>
                  <th>Curso</th>
                  <th>Tipo</th>
                  <th>Observaciones</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {asistencias.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '20px' }}>
                      Este docente no ha registrado asistencias aún
                    </td>
                  </tr>
                ) : (
                  asistencias.map((a) => {
                    const fechaReg = a.fecha_hora ? new Date(a.fecha_hora) : new Date(a.fecha + 'T00:00:00');
                    const horasTranscurridas = (new Date() - fechaReg) / (1000 * 60 * 60);
                    const editable = horasTranscurridas <= 24 && !a.bloqueado;
                    return (
                      <tr key={a.id}>
                        <td>{a.fecha}</td>
                        <td>{a.estudiante_apellidos} {a.estudiante_nombres} ({a.estudiante_codigo})</td>
                        <td>{a.curso_nombre || '—'}</td>
                        <td>
                          <span className={`badge ${asistenciaTipoColor(a.tipo)}`}>
                            {asistenciaTipoLabel(a.tipo)}
                          </span>
                        </td>
                        <td>{a.observaciones || '—'}</td>
                        <td>
                          {a.bloqueado ? (
                            <span className="badge badge-danger">🔒 Bloqueado</span>
                          ) : editable ? (
                            <span className="badge badge-success">✏️ Editable</span>
                          ) : (
                            <span className="badge badge-warning">⏰ Expirado</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab: Usuario vinculado */}
      {activeTab === 'usuario' && linkedUser && (
        <Card title="Usuario Vinculado" subtitle="Cuenta de acceso del sistema">
          <div className="info-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 'var(--spacing-3)' }}>
            <div><strong>Usuario:</strong> {linkedUser.username}</div>
            <div><strong>Email:</strong> {linkedUser.email}</div>
            <div><strong>Nombre:</strong> {linkedUser.nombres} {linkedUser.apellidos}</div>
            <div><strong>Rol:</strong> <span className="badge badge-info">{linkedUser.rol}</span></div>
            <div>
              <strong>Estado:</strong>{' '}
              <span className={`badge ${linkedUser.activo ? 'badge-success' : 'badge-danger'}`}>
                {linkedUser.activo ? 'Activo' : 'Inactivo'}
              </span>
            </div>
          </div>
        </Card>
      )}

      {activeTab === 'usuario' && !linkedUser && (
        <Card title="Usuario Vinculado">
          <div style={{ textAlign: 'center', padding: 'var(--spacing-4)', color: 'var(--text-muted)' }}>
            Este docente no tiene una cuenta de usuario vinculada.
            <br />
            <small>Para crear una cuenta, el email o número de documento del docente debe coincidir con un usuario del sistema.</small>
          </div>
        </Card>
      )}
    </div>
  );
};

export default DocenteDetail;
