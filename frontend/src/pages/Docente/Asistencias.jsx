/**
 * ============================================
 * DOCENTE ASISTENCIAS - Registro de asistencias
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Time-window restriction:
 *   DOCENTE = 24 horas desde la fecha del registro
 *   DIRECTOR/COORDINADOR = 7 días
 *   ADMIN = 30 días (privilegiado)
 *   SUPER_ADMIN = acceso completo
 * ============================================
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useI18n } from '../../i18n/I18nContext';
import { asistenciasApi, cursosApi, docentesApi } from '../../api';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';
import { useSearchParams } from 'react-router-dom';

// ---- Time-window helpers (mirror of backend logic) ----
const WINDOW_HOURS = {
  DOCENTE: 24,
  DIRECTOR: 168,
  COORDINADOR: 168,
  ADMIN: 720,
  SUPER_ADMIN: Infinity,
  SECRETARIA: 24,
};

const getLimitHours = (rol) => WINDOW_HOURS[rol] ?? 24;

/**
 * Check whether a given attendance record can be edited by the current role.
 * Returns { editable: boolean, reason: string|null, status: 'editable'|'expired'|'blocked' }
 */
const checkEditable = (asistencia, rol) => {
  if (rol === 'SUPER_ADMIN') {
    return { editable: true, reason: null, status: 'editable' };
  }
  if (asistencia?.bloqueado) {
    return {
      editable: false,
      reason: 'Bloqueado — solo un Super Administrador puede modificarlo',
      status: 'blocked',
    };
  }
  const limitHours = getLimitHours(rol);
  const now = new Date();
  const refDate = new Date(asistencia?.fecha_hora || `${asistencia?.fecha}T00:00:00`);
  const diffHours = (now - refDate) / (1000 * 60 * 60);
  if (diffHours > limitHours) {
    return {
      editable: false,
      reason: `Período de modificación (${limitHours}h) expirado`,
      status: 'expired',
    };
  }
  return { editable: true, reason: null, status: 'editable' };
};

/**
 * Check whether a NEW attendance can be created for a given date by the current role.
 */
const checkDateEditable = (fecha, rol) => {
  if (rol === 'SUPER_ADMIN') return { editable: true, reason: null };
  const limitHours = getLimitHours(rol);
  const now = new Date();
  const target = new Date(`${fecha}T23:59:59`);
  const diffHours = (now - target) / (1000 * 60 * 60);
  if (diffHours > limitHours) {
    return {
      editable: false,
      reason: `No puede registrar asistencia para una fecha con más de ${limitHours}h de antigüedad`,
    };
  }
  return { editable: true, reason: null };
};

const TIPOS = {
  P: { label: 'Present', short: '✅', className: 'badge-success' },
  T: { label: ' late arrivals', short: '⏰', className: 'badge-warning' },
  FJ: { label: 'Falta Justificada', short: '📝', className: 'badge-info' },
  FI: { label: 'Falta Injustificada', short: '❌', className: 'badge-danger' },
  A: { label: 'Ausente', short: '❌', className: 'badge-danger' },
  E: { label: 'Excusado', short: '📝', className: 'badge-info' },
  U: { label: 'Injustificada', short: '❌', className: 'badge-danger' },
  O: { label: 'Online', short: '💻', className: 'badge-info' },
};

const DocenteAsistencias = () => {
  const { user } = useAuth();
  const { t } = useI18n();
  const [searchParams] = useSearchParams();
  const cursoIdParam = searchParams.get('curso');

  const [asistencias, setAsistencias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedCurso, setSelectedCurso] = useState(null);
  const [cursos, setCursos] = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [selectedFecha, setSelectedFecha] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [registrando, setRegistrando] = useState(false);
  const [asistenciaForm, setAsistenciaForm] = useState({});
  const [existingRecords, setExistingRecords] = useState({});
  const [dateError, setDateError] = useState(null);

  const limitHours = getLimitHours(user?.rol);
  const isFullAccess = user?.rol === 'SUPER_ADMIN';

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        // Find the docente record matching the current user by email
        const docentesRes = await docentesApi.getAll();
        const docentes = docentesRes.data || [];
        const myDocente = docentes.find(
          (d) => d.email === user?.email || d.numero_documento === user?.username || d.usuario_id === user?.id
        );
        const docenteId = myDocente?.id || user?.id;
        const cursosRes = await cursosApi.getAll({ docente_id: docenteId });
        const cursosData = cursosRes.data || [];
        setCursos(cursosData);

        if (cursoIdParam) {
          const curso = cursosData.find((c) => c.id === parseInt(cursoIdParam));
          if (curso) {
            setSelectedCurso(curso);
            await loadEstudiantes(curso.id, selectedFecha);
            setShowModal(true);
          }
        }

        const asistenciasRes = await asistenciasApi.getAll();
        setAsistencias(asistenciasRes.data || []);
      } catch (error) {
        console.error('Error al cargar datos:', error);
        toast.error(t('common.error') || 'Error al cargar datos');
      } finally {
        setLoading(false);
      }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, cursoIdParam]);

  const loadEstudiantes = async (cursoId, fecha) => {
    try {
      const response = await cursosApi.getEstudiantes(cursoId);
      const ests = response.data || [];
      setEstudiantes(ests);

      // Check date editability for current role
      const dateCheck = checkDateEditable(fecha, user?.rol);
      setDateError(dateCheck.editable ? null : dateCheck.reason);

      // Fetch existing assistances for this date and course
      const existingRes = await asistenciasApi.getAll({
        curso_id: cursoId,
        fecha: fecha,
      });
      const existing = existingRes.data || [];

      const recordsMap = {};
      existing.forEach((a) => {
        recordsMap[a.estudiante_id] = a;
      });
      setExistingRecords(recordsMap);

      const form = {};
      ests.forEach((est) => {
        const found = recordsMap[est.id];
        form[est.id] = {
          tipo: found ? found.tipo : 'P',
          observaciones: found ? found.observaciones || '' : '',
        };
      });
      setAsistenciaForm(form);
    } catch (error) {
      toast.error(t('common.error') || 'Error al cargar estudiantes');
    }
  };

  const handleCursoSelect = async (curso) => {
    setSelectedCurso(curso);
    await loadEstudiantes(curso.id, selectedFecha);
    setShowModal(true);
  };

  const handleFechaChange = async (fecha) => {
    setSelectedFecha(fecha);
    if (selectedCurso) {
      await loadEstudiantes(selectedCurso.id, fecha);
    }
  };

  const handleAsistenciaChange = (estudianteId, field, value) => {
    setAsistenciaForm((prev) => ({
      ...prev,
      [estudianteId]: {
        ...prev[estudianteId],
        [field]: value,
      },
    }));
  };

  const handleRegistrarAsistencia = async () => {
    if (dateError) {
      toast.error(dateError);
      return;
    }
    try {
      setRegistrando(true);
      const asistenciasData = Object.entries(asistenciaForm).map(
        ([estudianteId, data]) => ({
          estudiante_id: parseInt(estudianteId),
          curso_id: selectedCurso.id,
          fecha: selectedFecha,
          tipo: data.tipo,
          observaciones: data.observaciones || null,
        })
      );

      await asistenciasApi.registerMassive({ asistencias: asistenciasData });
      toast.success(
        t('asistencia.saved') || 'Asistencia registrada exitosamente'
      );
      setShowModal(false);

      const asistenciasRes = await asistenciasApi.getAll();
      setAsistencias(asistenciasRes.data || []);
    } catch (error) {
      console.error('Error al registrar asistencia:', error);
      toast.error(
        error.response?.data?.message ||
          (t('asistencia.error') || 'Error al registrar asistencia')
      );
    } finally {
      setRegistrando(false);
    }
  };

  // Determine if existing records can be edited
  const recordStatus = useMemo(() => {
    const status = {};
    Object.entries(existingRecords).forEach(([estId, rec]) => {
      status[estId] = checkEditable(rec, user?.rol);
    });
    return status;
  }, [existingRecords, user?.rol]);

  // A record is locked if: date is too old OR any existing record is blocked/expired
  const isFormLocked = useMemo(() => {
    if (dateError) return true;
    // If any existing record is not editable, lock the form
    const hasLocked = Object.values(recordStatus).some(
      (s) => !s.editable && s.status !== 'editable'
    );
    return hasLocked;
  }, [dateError, recordStatus]);

  const columns = [
    {
      key: 'estudiante_nombre',
      label: t('asistencia.student') || 'Estudiante',
      render: (value, row) =>
        value ||
        (row.estudiante_nombres
          ? `${row.estudiante_nombres} ${row.estudiante_apellidos || ''}`
          : '—'),
    },
    { key: 'curso_nombre', label: t('nav.cursos') || 'Curso' },
    { key: 'fecha', label: t('common.date') || 'Fecha' },
    {
      key: 'tipo',
      label: t('asistencia.status') || 'Estado',
      render: (value) => {
        const info = TIPOS[value] || TIPOS.P;
        return <span className={`badge ${info.className}`}>{info.label}</span>;
      },
    },
    {
      key: 'time_window',
      label: t('asistencia.editable') || 'Editable',
      render: (_, row) => {
        const st = checkEditable(row, user?.rol);
        if (st.status === 'editable') {
          return (
            <span className="badge badge-success" title={st.reason || ''}>
              ✓ {t('asistance.yes') || 'Sí'}
            </span>
          );
        }
        if (st.status === 'blocked') {
          return (
            <span className="badge badge-danger" title={st.reason}>
              🔒 {t('asistencia.blocked') || 'Bloqueado'}
            </span>
          );
        }
        return (
          <span className="badge badge-warning" title={st.reason}>
            ⏳ {t('asistencia.expired') || 'Expirado'}
          </span>
        );
      },
    },
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label={t('common.loading') || 'Cargando asistencias...'} />
      </div>
    );
  }

  return (
    <div className="docente-asistencias fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">✅ {t('nav.asistencias') || 'Control de Asistencia'}</h1>
          <p className="page-subtitle">
            {t('asistencia.subtitle') || 'Registro de asistencia de estudiantes'}
          </p>
        </div>
      </div>

      {/* Time-window policy info banner */}
      <div className="time-window-banner">
        <span className="tw-icon">ℹ️</span>
        <div className="tw-content">
          <strong>{t('asistencia.policyTitle') || 'Política de modificación'}:</strong>{' '}
          {isFullAccess ? (
            t('asistencia.fullAccess') ||
            'Tienes acceso completo — puedes modificar cualquier registro.'
          ) : (
            <>
              {t('asistencia.policyDesc') ||
                `Puedes registrar o modificar asistencias dentro de un período de ${limitHours}h desde la fecha del registro.`}{' '}
              {limitHours === 24
                ? t('asistencia.teacherNote') ||
                  '(Docente: acceso temporal restringido a 24 horas)'
                : `(${user?.rol}: ${limitHours}h)`}
            </>
          )}
        </div>
      </div>

      <div className="cursos-section">
        <h3 className="cursos-title">📚 {t('asistencia.yourCourses') || 'Tus Cursos'}</h3>
        {cursos.length === 0 ? (
          <p className="no-cursos">
            {t('asistencia.noCourses') || 'No tienes cursos asignados'}
          </p>
        ) : (
          <div className="cursos-grid">
            {cursos.map((curso) => (
              <div key={curso.id} className="curso-card">
                <h4>{curso.nombre}</h4>
                <p>
                  {curso.grado_nombre || 'Sin grado'} • {curso.horas_semanales}h/sem
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleCursoSelect(curso)}
                  aria-label={`Registrar asistencia para ${curso.nombre}`}
                >
                  📋 {t('asistencia.register') || 'Registrar Asistencia'}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Card title="📊 Historial de Asistencias">
        <Table
          columns={columns}
          data={asistencias}
          loading={loading}
          emptyMessage={t('asistencia.noRecords') || 'No hay registros de asistencia'}
          caption={t('asistencia.history') || 'Historial de asistencias'}
        />
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={`📋 ${t('asistencia.register') || 'Registrar Asistencia'} - ${selectedCurso?.nombre}`}
        size="lg"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setShowModal(false)}
              disabled={registrando}
            >
              {t('common.cancel') || 'Cancelar'}
            </Button>
            <Button
              variant="primary"
              onClick={handleRegistrarAsistencia}
              loading={registrando}
              disabled={isFormLocked}
            >
              {t('common.save') || 'Guardar Asistencia'}
            </Button>
          </>
        }
      >
        <div className="asistencia-modal">
          {/* Date error / lock warning */}
          {dateError && (
            <div className="asistencia-warning asistencia-warning-error">
              ⚠️ {dateError}
            </div>
          )}
          {!dateError && isFormLocked && (
            <div className="asistencia-warning asistencia-warning-locked">
              🔒{' '}
              {t('asistencia.lockedMsg') ||
                'Algunos registros ya no son editables (período expirado o bloqueado).'}
            </div>
          )}
          {!isFormLocked && !dateError && (
            <div className="asistencia-warning asistencia-warning-ok">
              ✅{' '}
              {t('asistencia.editableMsg') ||
                'Puedes registrar y modificar la asistencia para esta fecha.'}
            </div>
          )}

          <div className="asistencia-fecha">
            <label htmlFor="fecha-asistencia" className="form-label">
              {t('common.date') || 'Fecha'}:
            </label>
            <input
              id="fecha-asistencia"
              type="date"
              value={selectedFecha}
              onChange={(e) => handleFechaChange(e.target.value)}
              className="form-input"
              aria-label="Fecha de asistencia"
              max={isFullAccess ? undefined : new Date().toISOString().split('T')[0]}
            />
            <span className="estudiantes-count">
              {estudiantes.length} {t('asistencia.students') || 'estudiantes'}
            </span>
          </div>

          <div className="asistencia-table-wrap">
            <table
              className="asistencia-table"
              role="table"
              aria-label="Registro de asistencia por estudiante"
            >
              <thead>
                <tr>
                  <th scope="col">{t('asistencia.student') || 'Estudiante'}</th>
                  <th scope="col">{t('asistencia.status') || 'Estado'}</th>
                  <th scope="col">{t('asistencia.observations') || 'Observaciones'}</th>
                  <th scope="col">{t('asistencia.editStatus') || 'Edición'}</th>
                </tr>
              </thead>
              <tbody>
                {estudiantes.map((estudiante) => {
                  const recStatus = recordStatus[estudiante.id];
                  const isRowLocked =
                    isFormLocked || (recStatus && !recStatus.editable);
                  return (
                    <tr key={estudiante.id}>
                      <td>
                        {estudiante.nombres} {estudiante.apellidos}
                        <span className="estudiante-codigo">{estudiante.codigo}</span>
                      </td>
                      <td>
                        <select
                          value={asistenciaForm[estudiante.id]?.tipo || 'P'}
                          onChange={(e) =>
                            handleAsistenciaChange(estudiante.id, 'tipo', e.target.value)
                          }
                          disabled={isRowLocked}
                          className="asistencia-select"
                          aria-label={`Estado de asistencia para ${estudiante.nombres} ${estudiante.apellidos}`}
                        >
                          <option value="P">✅ Present</option>
                          <option value="T">⏰ late arrivals</option>
                          <option value="FJ">📝 Excused Absence</option>
                          <option value="FI">❌ Unjustified absence</option>
                          <option value="O">💻 Online</option>
                        </select>
                      </td>
                      <td>
                        <input
                          type="text"
                          placeholder={t('asistencia.observations') || 'Observaciones'}
                          value={asistenciaForm[estudiante.id]?.observaciones || ''}
                          onChange={(e) =>
                            handleAsistenciaChange(
                              estudiante.id,
                              'observaciones',
                              e.target.value
                            )
                          }
                          disabled={isRowLocked}
                          className="asistencia-observacion"
                          aria-label={`Observaciones para ${estudiante.nombres} ${estudiante.apellidos}`}
                        />
                      </td>
                      <td>
                        {recStatus ? (
                          recStatus.status === 'editable' ? (
                            <span className="badge badge-success" title={recStatus.reason || ''}>
                              ✓
                            </span>
                          ) : recStatus.status === 'blocked' ? (
                            <span className="badge badge-danger" title={recStatus.reason}>
                              🔒
                            </span>
                          ) : (
                            <span className="badge badge-warning" title={recStatus.reason}>
                              ⏳
                            </span>
                          )
                        ) : (
                          <span className="badge badge-info" title={t('asistencia.newRecord') || 'Registro nuevo'}>
                            🆕
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      <style>{`
        .time-window-banner {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          background: linear-gradient(135deg, rgba(139, 95, 207, 0.08), rgba(179, 128, 255, 0.08));
          border: 1px solid rgba(139, 95, 207, 0.25);
          border-radius: 10px;
          padding: 12px 16px;
          margin-bottom: 20px;
          font-size: 0.875rem;
          color: var(--text-primary, #1f2937);
        }
        .time-window-banner .tw-icon {
          font-size: 1.1rem;
          flex-shrink: 0;
        }
        .time-window-banner .tw-content {
          line-height: 1.5;
        }
        .asistencia-warning {
          padding: 10px 14px;
          border-radius: 8px;
          margin-bottom: 12px;
          font-size: 0.875rem;
          font-weight: 500;
        }
        .asistencia-warning-error {
          background: #fef2f2;
          color: #991b1b;
          border: 1px solid #fecaca;
        }
        .asistencia-warning-locked {
          background: #fff7ed;
          color: #9a3412;
          border: 1px solid #fed7aa;
        }
        .asistencia-warning-ok {
          background: #f0fdf4;
          color: #166534;
          border: 1px solid #bbf7d0;
        }
      `}</style>
    </div>
  );
};

export default DocenteAsistencias;
