/**
 * ============================================
 * PADRES SEGUIMIENTO - Seguimiento académico
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useI18n } from '../../i18n/I18nContext';
import Card from '../../components/common/Card';
import KpiCard from '../../components/features/dashboard/KpiCard';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const PadresSeguimiento = () => {
  const { user } = useAuth();
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [notas, setNotas] = useState([]);
  const [asistencias, setAsistencias] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const childrenData = [
          { id: 1, nombres: 'Juan Carlos', apellidos: 'Pérez Gómez', grado: '2° Primaria', seccion: 'A' },
          { id: 2, nombres: 'María Fernanda', apellidos: 'Pérez Gómez', grado: '3° Primaria', seccion: 'B' },
        ];
        setChildren(childrenData);
        setSelectedChild(childrenData[0]);

        setNotas([
          { curso: t('padre.math'), nota: 17, estado: 'Aprobado', bimestre: 'I' },
          { curso: t('padre.communication'), nota: 16, estado: 'Aprobado', bimestre: 'I' },
          { curso: t('padre.science'), nota: 18, estado: 'Aprobado', bimestre: 'I' },
          { curso: t('padre.history'), nota: 15, estado: 'Aprobado', bimestre: 'I' },
          { curso: t('padre.art'), nota: 14, estado: 'Aprobado', bimestre: 'I' },
          { curso: t('padre.english'), nota: 12, estado: 'En recuperación', bimestre: 'I' },
        ]);

        setAsistencias([
          { fecha: '2025-03-10', curso: t('padre.math'), estado: 'Presente' },
          { fecha: '2025-03-10', curso: t('padre.communication'), estado: 'Presente' },
          { fecha: '2025-03-11', curso: t('padre.science'), estado: 'Tardía' },
          { fecha: '2025-03-11', curso: t('padre.history'), estado: 'Presente' },
        ]);
      } catch (error) {
        console.error('Error al cargar datos:', error);
        toast.error(t('padre.errorLoad'));
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user, t]);

  const calcularPromedio = () => {
    const notasValidas = notas.filter(n => n.nota !== null);
    if (notasValidas.length === 0) {return 0;}
    const suma = notasValidas.reduce((acc, n) => acc + n.nota, 0);
    return (suma / notasValidas.length);
  };

  const getNotaColor = (nota) => {
    if (nota >= 16) {return 'var(--success)';}
    if (nota >= 13) {return 'var(--primary)';}
    if (nota >= 11) {return 'var(--warning)';}
    return 'var(--error)';
  };

  const getNotaStatus = (nota) => {
    if (nota >= 13) {return { label: t('padre.approvedStatus'), className: 'badge-success' };}
    if (nota >= 11) {return { label: t('padre.recoveryStatus'), className: 'badge-warning' };}
    return { label: t('padre.failedStatus'), className: 'badge-danger' };
  };

  const translateAttendanceStatus = (estado) => {
    if (estado === 'Presente') {return t('padre.present');}
    if (estado === 'Tardía') {return t('padre.late');}
    if (estado === 'Falta Justificada') {return t('padre.excusedAbsence');}
    if (estado === 'Falta Injustificada') {return t('padre.unexcusedAbsence');}
    return estado;
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label={t('padre.loadingPanel')} />
      </div>
    );
  }

  const promedio = calcularPromedio();

  return (
    <div className="padres-seguimiento fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">📊 {t('padre.academicTracking')}</h1>
          <p className="page-subtitle">{t('padre.trackingDesc')}</p>
        </div>
      </div>

      <div className="child-selector">
        {children.map((child) => (
          <button
            key={child.id}
            className={`child-btn ${selectedChild?.id === child.id ? 'active' : ''}`}
            onClick={() => {
              setSelectedChild(child);
            }}
            aria-label={t('padre.selectChild').replace('{name}', `${child.nombres} ${child.apellidos}`)}
          >
            {child.nombres} {child.apellidos}
          </button>
        ))}
      </div>

      {selectedChild && (
        <>
          <div className="info-grid">
            <Card title={`👤 ${t('padre.studentInfo')}`} className="info-card">
              <div className="info-list">
                <div><strong>{t('padre.name')}</strong> {selectedChild.nombres} {selectedChild.apellidos}</div>
                <div><strong>{t('padre.grade')}</strong> {selectedChild.grado}</div>
                <div><strong>{t('padre.section')}</strong> {selectedChild.seccion}</div>
                <div>
                  <strong>{t('padre.status')}</strong> 
                  <span className={`badge ${promedio >= 13 ? 'badge-success' : 'badge-warning'}`}>
                    {promedio >= 13 ? t('padre.regular') : t('padre.recovery')}
                  </span>
                </div>
              </div>
            </Card>

            <Card title={`📈 ${t('padre.academicSummary')}`} className="info-card">
              <div className="resumen-stats">
                <div className="resumen-stat">
                  <div className="resumen-value">{promedio.toFixed(1)}</div>
                  <div className="resumen-label">{t('padre.avg')}</div>
                </div>
                <div className="resumen-stat">
                  <div className="resumen-value">{notas.filter(n => n.estado === 'Aprobado').length}</div>
                  <div className="resumen-label">{t('padre.approved')}</div>
                </div>
                <div className="resumen-stat">
                  <div className="resumen-value">{notas.filter(n => n.estado === 'En recuperación').length}</div>
                  <div className="resumen-label">{t('padre.recoveryCount')}</div>
                </div>
                <div className="resumen-stat">
                  <div className="resumen-value">{notas.filter(n => n.estado === 'Desaprobado').length}</div>
                  <div className="resumen-label">{t('padre.failed')}</div>
                </div>
              </div>
            </Card>
          </div>

          <Card title={`📝 ${t('padre.gradesByCourse')}`} className="notas-card">
            <div className="notas-list">
              {notas.map((nota, index) => {
                const status = getNotaStatus(nota.nota);
                return (
                  <div key={index} className="nota-item">
                    <div className="nota-curso">{nota.curso}</div>
                    <div className="nota-bimestre">{t('padre.bimester').replace('{n}', nota.bimestre)}</div>
                    <div className="nota-valor" style={{ color: getNotaColor(nota.nota) }}>
                      {nota.nota}
                    </div>
                    <span className={`badge ${status.className}`}>
                      {status.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card title={`✅ ${t('padre.recentAttendance')}`} className="asistencias-card">
            <div className="asistencias-list">
              {asistencias.map((asistencia, index) => (
                <div key={index} className="asistencia-item">
                  <div>
                    <div className="asistencia-curso">{asistencia.curso}</div>
                    <div className="asistencia-fecha">{asistencia.fecha}</div>
                  </div>
                  <span className={`badge ${asistencia.estado === 'Presente' ? 'badge-success' : 'badge-warning'}`}>
                    {translateAttendanceStatus(asistencia.estado)}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card title={`💡 ${t('padre.recommendations')}`} className="recomendaciones-card">
            <div className="recomendacion fortaleza">
              <div className="recomendacion-icon">✅</div>
              <div>
                <div className="recomendacion-titulo">{t('padre.strengths')}</div>
                <p>{t('padre.strengthsDesc').replace('{name}', selectedChild.nombres)}</p>
              </div>
            </div>
            <div className="recomendacion mejora">
              <div className="recomendacion-icon">📈</div>
              <div>
                <div className="recomendacion-titulo">{t('padre.improvementAreas')}</div>
                <p>{t('padre.improvementDesc')}</p>
              </div>
            </div>
          </Card>
        </>
      )}

    </div>
  );
};

export default PadresSeguimiento;