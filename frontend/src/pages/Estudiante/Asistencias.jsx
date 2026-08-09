/**
 * ============================================
 * ESTUDIANTE ASISTENCIAS - Consulta de asistencias
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { estudiantesApi, asistenciasApi } from '../../api';
import Card from '../../components/common/Card';
import KpiCard from '../../components/features/dashboard/KpiCard';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const EstudianteAsistencias = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [asistencias, setAsistencias] = useState([]);
  const [stats, setStats] = useState({
    presentes: 0,
    tardanzas: 0,
    faltasJustificadas: 0,
    faltasInjustificadas: 0,
    total: 0,
    porcentajeAsistencia: 0
  });
  const [selectedCurso, setSelectedCurso] = useState('todos');

  useEffect(() => {
    const loadAsistencias = async () => {
      try {
        setLoading(true);
        const estudianteRes = await estudiantesApi.getAll({ search: user?.username });
        const estudiante = estudianteRes.data?.[0];
        
        if (estudiante) {
          const response = await asistenciasApi.getAll({ estudiante_id: estudiante.id });
          const data = response.data || [];
          setAsistencias(data);
          
          const presentes = data.filter(a => a.tipo === 'P').length;
          const tardanzas = data.filter(a => a.tipo === 'T').length;
          const faltasJustificadas = data.filter(a => a.tipo === 'FJ').length;
          const faltasInjustificadas = data.filter(a => a.tipo === 'FI').length;
          const total = data.length;
          const porcentajeAsistencia = total > 0 
            ? Math.round((presentes / total) * 100) 
            : 0;
          
          setStats({
            presentes,
            tardanzas,
            faltasJustificadas,
            faltasInjustificadas,
            total,
            porcentajeAsistencia
          });
        }
      } catch (error) {
        console.error('Error al cargar asistencias:', error);
        toast.error('Error al cargar asistencias');
      } finally {
        setLoading(false);
      }
    };
    loadAsistencias();
  }, [user]);

  const cursos = [...new Set(asistencias.map(a => a.curso_nombre).filter(Boolean))];
  const asistenciasFiltradas = selectedCurso === 'todos'
    ? asistencias
    : asistencias.filter(a => a.curso_nombre === selectedCurso);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando asistencias..." />
      </div>
    );
  }

  const statusMap = {
    'P': { label: 'Presente', className: 'badge-success', icon: '✅' },
    'T': { label: 'Tardanza', className: 'badge-warning', icon: '⏰' },
    'FJ': { label: 'Falta Justificada', className: 'badge-info', icon: '📝' },
    'FI': { label: 'Falta Injustificada', className: 'badge-danger', icon: '❌' }
  };

  return (
    <div className="estudiante-asistencias fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">✅ Mi Asistencia</h1>
          <p className="page-subtitle">Registro de asistencia académica</p>
        </div>
      </div>

      <div className="dashboard-stats">
        <KpiCard
          title="Asistencia"
          value={`${stats.porcentajeAsistencia}%`}
          icon="📊"
          color={stats.porcentajeAsistencia >= 80 ? 'green' : stats.porcentajeAsistencia >= 60 ? 'orange' : 'red'}
          subtitle={`${stats.presentes}/${stats.total} presentes`}
        />
        <KpiCard
          title="Presentes"
          value={stats.presentes}
          icon="✅"
          color="green"
        />
        <KpiCard
          title="Tardanzas"
          value={stats.tardanzas}
          icon="⏰"
          color="orange"
        />
        <KpiCard
          title="Faltas"
          value={stats.faltasJustificadas + stats.faltasInjustificadas}
          icon="❌"
          color="red"
          subtitle={`${stats.faltasJustificadas} justificadas, ${stats.faltasInjustificadas} injustificadas`}
        />
      </div>

      {cursos.length > 0 && (
        <div className="filter-bar">
          <span className="filter-label">Filtrar por curso:</span>
          <button
            className={`filter-btn ${selectedCurso === 'todos' ? 'active' : ''}`}
            onClick={() => setSelectedCurso('todos')}
            aria-label="Mostrar todas las asistencias"
          >
            Todos
          </button>
          {cursos.map((curso) => (
            <button
              key={curso}
              className={`filter-btn ${selectedCurso === curso ? 'active' : ''}`}
              onClick={() => setSelectedCurso(curso)}
              aria-label={`Filtrar por curso ${curso}`}
            >
              {curso}
            </button>
          ))}
        </div>
      )}

      <Card title="Registro Detallado">
        {asistenciasFiltradas.length === 0 ? (
          <p className="empty-message">
            {selectedCurso === 'todos' 
              ? 'No hay registros de asistencia' 
              : `No hay registros para el curso ${selectedCurso}`}
          </p>
        ) : (
          <div className="asistencias-list">
            {asistenciasFiltradas.map((asistencia, index) => {
              const status = statusMap[asistencia.tipo] || statusMap['P'];
              return (
                <div key={index} className="asistencia-item">
                  <div className="asistencia-info">
                    <div className="asistencia-curso">{asistencia.curso_nombre || 'Curso'}</div>
                    <div className="asistencia-fecha">{asistencia.fecha}</div>
                    {asistencia.observaciones && (
                      <div className="asistencia-observacion">{asistencia.observaciones}</div>
                    )}
                  </div>
                  <div className="asistencia-status">
                    <span className="status-icon">{status.icon}</span>
                    <span className={`badge ${status.className}`}>
                      {status.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <style>{`
        .fade-in {
          animation: fadeIn 0.4s ease;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .fade-in {
            animation: none;
          }
        }
        .estudiante-asistencias {
          padding: var(--spacing-6);
        }
        .page-header {
          margin-bottom: var(--spacing-6);
        }
        .page-title {
          font-size: var(--text-2xl);
          font-weight: var(--font-weight-bold);
          color: var(--text-primary);
          margin: 0;
        }
        .page-subtitle {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          margin: var(--spacing-1) 0 0;
        }
        .dashboard-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: var(--spacing-4);
          margin-bottom: var(--spacing-6);
        }
        .filter-bar {
          display: flex;
          gap: var(--spacing-2);
          margin-bottom: var(--spacing-4);
          flex-wrap: wrap;
          align-items: center;
        }
        .filter-label {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          padding: var(--spacing-1) 0;
        }
        .filter-btn {
          padding: var(--spacing-1) var(--spacing-3);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-full);
          background: var(--bg-card);
          cursor: pointer;
          font-size: var(--text-sm);
          color: var(--text-secondary);
          transition: all 0.3s ease;
          font-family: var(--font-family);
          min-height: 36px;
        }
        .filter-btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .filter-btn.active {
          border-color: var(--primary-500);
          background: var(--primary-50);
          color: var(--primary-500);
          font-weight: var(--font-weight-medium);
        }
        .filter-btn:hover:not(.active) {
          background: var(--gray-50);
        }
        .empty-message {
          color: var(--text-secondary);
          text-align: center;
          padding: var(--spacing-6) 0;
          margin: 0;
        }
        .asistencias-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-2);
        }
        .asistencia-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-3) var(--spacing-4);
          background: var(--gray-50);
          border-radius: var(--radius-md);
          transition: all 0.3s ease;
        }
        .asistencia-item:hover {
          background: var(--gray-100);
        }
        @media (prefers-reduced-motion: reduce) {
          .asistencia-item {
            transition: none;
          }
          .asistencia-item:hover {
            background: var(--gray-50);
          }
        }
        .asistencia-info {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-1);
        }
        .asistencia-curso {
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
        }
        .asistencia-fecha {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .asistencia-observacion {
          font-size: var(--text-xs);
          color: var(--text-secondary);
          font-style: italic;
        }
        .asistencia-status {
          display: flex;
          align-items: center;
          gap: var(--spacing-2);
        }
        .status-icon {
          font-size: var(--text-base);
        }
        .badge {
          display: inline-block;
          padding: 2px 10px;
          border-radius: var(--radius-full);
          font-size: var(--text-xs);
          font-weight: var(--font-weight-medium);
        }
        .badge-success {
          background: var(--success-light);
          color: var(--success);
        }
        .badge-danger {
          background: var(--error-light);
          color: var(--error);
        }
        .badge-warning {
          background: var(--warning-light);
          color: var(--warning);
        }
        .badge-info {
          background: var(--primary-100);
          color: var(--primary-600);
        }
        @media (max-width: 768px) {
          .estudiante-asistencias {
            padding: var(--spacing-4);
          }
          .dashboard-stats {
            grid-template-columns: 1fr 1fr;
          }
          .asistencia-item {
            flex-direction: column;
            align-items: flex-start;
            gap: var(--spacing-2);
          }
          .asistencia-status {
            width: 100%;
            justify-content: space-between;
          }
        }
        @media (max-width: 480px) {
          .dashboard-stats {
            grid-template-columns: 1fr;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .filter-btn {
            transition: none;
          }
        }
        @media (prefers-contrast: high) {
          .filter-btn {
            border: 2px solid var(--text-secondary);
          }
          .filter-btn.active {
            border: 2px solid var(--text-primary);
          }
          .filter-btn:focus-visible {
            outline: 3px solid var(--text-primary);
            outline-offset: 3px;
          }
        }
      `}</style>
    </div>
  );
};

export default EstudianteAsistencias;