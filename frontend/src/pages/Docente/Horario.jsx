/**
 * ============================================
 * DOCENTE HORARIO - Vista de horario del docente
 * ============================================
 * Muestra el horario semanal del docente actual (Lun-Vie).
 * Read-only: los docentes consultan su horario asignado.
 * ============================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useI18n } from '../../i18n/I18nContext';
import { horariosGeneralesApi, docentesApi } from '../../api';
import Spinner from '../../components/common/Spinner';
import Card from '../../components/common/Card';
import toast from 'react-hot-toast';

const DIAS = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
const DIAS_LABELS = {
  LUNES: 'Lunes',
  MARTES: 'Martes',
  MIERCOLES: 'Miércoles',
  JUEVES: 'Jueves',
  VIERNES: 'Viernes',
  SABADO: 'Sábado',
  DOMINGO: 'Domingo',
};

const DocenteHorario = () => {
  const { user } = useAuth();
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [horarios, setHorarios] = useState([]);
  const [docenteId, setDocenteId] = useState(null);

  useEffect(() => {
    const loadHorario = async () => {
      try {
        setLoading(true);
        // Find the docente record matching the current user
        const docentesRes = await docentesApi.getAll();
        const docentes = docentesRes.data || [];
        const myDocente = docentes.find(
          (d) =>
            d.email === user?.email ||
            d.numero_documento === user?.username ||
            d.usuario_id === user?.id
        );
        if (myDocente) {
          setDocenteId(myDocente.id);
          const horarioRes = await horariosGeneralesApi.getByDocente(myDocente.id);
          setHorarios(horarioRes.data || []);
        } else {
          setHorarios([]);
        }
      } catch (error) {
        toast.error(t('common.error') || 'Error al cargar horario');
      } finally {
        setLoading(false);
      }
    };
    loadHorario();
  }, [user, t]);

  // Build grid per day, sorted by start time
  const horarioGrid = DIAS.reduce((acc, dia) => {
    acc[dia] = horarios
      .filter((h) => h.dia === dia)
      .sort((a, b) => (a.hora_inicio || '').localeCompare(b.hora_inicio || ''));
    return acc;
  }, {});

  // Collect unique time slots
  const allSlots = [
    ...new Set(horarios.map((h) => `${h.hora_inicio}-${h.hora_fin}`)),
  ].sort();

  const daysToShow = DIAS.slice(0, 6); // Lunes to Sábado

  if (loading) {
    return (
      <div className="page-loading">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="docente-horario-page">
      <div className="page-header">
        <h1 className="page-title">🗓️ {t('nav.horario') || 'Mi Horario'}</h1>
        <p className="page-subtitle">
          {t('horario.subtitle') || 'Horario semanal de clases asignadas'}
        </p>
      </div>

      {horarios.length === 0 ? (
        <Card className="empty-state-card">
          <div className="empty-state">
            <span className="empty-icon" style={{ fontSize: '3rem' }}>📭</span>
            <h3>{t('horario.noClasses') || 'No tienes clases asignadas'}</h3>
            <p>
              {t('horario.noClassesDesc') ||
                'Aún no se ha asignado un horario. Contacta con la administración.'}
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* Grid view */}
          <Card className="horario-grid-card" padding="0">
            <div className="horario-grid-wrapper">
              <table className="horario-grid-table">
                <thead>
                  <tr>
                    <th className="time-col-header">{t('horario.hora') || 'Hora'}</th>
                    {daysToShow.map((dia) => (
                      <th key={dia}>{DIAS_LABELS[dia]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allSlots.length === 0 ? (
                    <tr>
                      <td colSpan={daysToShow.length + 1} className="no-data">
                        {t('horario.noSlots') || 'Sin horarios definidos'}
                      </td>
                    </tr>
                  ) : (
                    allSlots.map((slot) => {
                      const [inicio, fin] = slot.split('-');
                      return (
                        <tr key={slot}>
                          <td className="time-col">
                            <span className="time-start">{inicio}</span>
                            <span className="time-sep">—</span>
                            <span className="time-end">{fin}</span>
                          </td>
                          {daysToShow.map((dia) => {
                            const item = horarioGrid[dia]?.find(
                              (h) => `${h.hora_inicio}-${h.hora_fin}` === slot
                            );
                            return (
                              <td key={dia} className={item ? 'has-class' : 'empty-cell'}>
                                {item ? (
                                  <div className="class-cell">
                                    <div className="class-materia">
                                      {item.materia || item.curso_nombre || '—'}
                                    </div>
                                    {item.aula && (
                                      <div className="class-aula">
                                        📍 {item.aula}
                                      </div>
                                    )}
                                    {item.sucursal_nombre && (
                                      <div className="class-sucursal">
                                        🏫 {item.sucursal_nombre}
                                      </div>
                                    )}
                                  </div>
                                ) : null}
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
          </Card>

          {/* List view (mobile-friendly) */}
          <div className="horario-list-section">
            <h2 className="section-title">{t('horario.classList') || 'Lista de Clases'}</h2>
            <div className="horario-list">
              {daysToShow.map((dia) => {
                const items = horarioGrid[dia] || [];
                if (items.length === 0) return null;
                return (
                  <Card key={dia} className="horario-day-card">
                    <h3 className="day-card-title">{DIAS_LABELS[dia]}</h3>
                    <div className="day-classes">
                      {items.map((item) => (
                        <div key={item.id} className="day-class-item">
                          <div className="class-time">
                            {item.hora_inicio} — {item.hora_fin}
                          </div>
                          <div className="class-info">
                            <span className="class-name">
                              {item.materia || item.curso_nombre || '—'}
                            </span>
                            {item.aula && <span className="class-meta">📍 {item.aula}</span>}
                            {item.sucursal_nombre && (
                              <span className="class-meta">🏫 {item.sucursal_nombre}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </>
      )}

      <style>{`
        .docente-horario-page .page-header {
          margin-bottom: 1.5rem;
        }
        .docente-horario-page .page-title {
          font-size: 1.75rem;
          font-weight: 700;
          color: var(--primary-700, #6d28d9);
          margin: 0 0 0.25rem 0;
        }
        .docente-horario-page .page-subtitle {
          color: var(--text-secondary, #6b7280);
          font-size: 0.95rem;
          margin: 0;
        }
        .empty-state-card {
          text-align: center;
          padding: 3rem 1.5rem;
        }
        .empty-state .empty-icon {
          display: block;
          margin-bottom: 1rem;
        }
        .empty-state h3 {
          color: var(--primary-700, #6d28d9);
          margin: 0 0 0.5rem 0;
        }
        .empty-state p {
          color: var(--text-secondary, #6b7280);
        }
        .horario-grid-card {
          overflow: hidden;
        }
        .horario-grid-wrapper {
          overflow-x: auto;
        }
        .horario-grid-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 700px;
        }
        .horario-grid-table th,
        .horario-grid-table td {
          border: 1px solid var(--border-color, #e5e7eb);
          padding: 0.75rem;
          text-align: left;
          vertical-align: top;
        }
        .horario-grid-table thead th {
          background: var(--primary-50, #f5f3ff);
          color: var(--primary-700, #6d28d9);
          font-weight: 600;
          font-size: 0.9rem;
          position: sticky;
          top: 0;
        }
        .time-col-header {
          width: 110px;
        }
        .time-col {
          background: var(--primary-50, #f5f3ff);
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--primary-700, #6d28d9);
          white-space: nowrap;
        }
        .time-col .time-sep {
          margin: 0 0.25rem;
          color: var(--text-tertiary, #9ca3af);
        }
        .empty-cell {
          background: var(--bg-subtle, #fafafa);
        }
        .has-class {
          background: #fff;
        }
        .class-cell {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }
        .class-materia {
          font-weight: 600;
          font-size: 0.9rem;
          color: var(--primary-700, #6d28d9);
        }
        .class-aula,
        .class-sucursal {
          font-size: 0.8rem;
          color: var(--text-secondary, #6b7280);
        }
        .no-data {
          text-align: center;
          padding: 2rem;
          color: var(--text-tertiary, #9ca3af);
        }
        .horario-list-section {
          margin-top: 2rem;
        }
        .section-title {
          font-size: 1.25rem;
          font-weight: 600;
          color: var(--primary-700, #6d28d9);
          margin: 0 0 1rem 0;
        }
        .horario-list {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 1rem;
        }
        .horario-day-card {
          padding: 1.25rem;
        }
        .day-card-title {
          font-size: 1.1rem;
          font-weight: 600;
          color: var(--primary-700, #6d28d9);
          margin: 0 0 0.75rem 0;
          padding-bottom: 0.5rem;
          border-bottom: 2px solid var(--primary-100, #ede9fe);
        }
        .day-classes {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .day-class-item {
          display: flex;
          gap: 0.75rem;
          align-items: flex-start;
          padding: 0.5rem;
          border-radius: 0.5rem;
          background: var(--primary-50, #f5f3ff);
        }
        .class-time {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--primary-600, #7c3aed);
          white-space: nowrap;
          min-width: 95px;
        }
        .class-info {
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
        }
        .class-name {
          font-weight: 600;
          font-size: 0.9rem;
        }
        .class-meta {
          font-size: 0.78rem;
          color: var(--text-secondary, #6b7280);
        }
        .page-loading {
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 300px;
        }
      `}</style>
    </div>
  );
};

export default DocenteHorario;
