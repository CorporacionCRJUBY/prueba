/**
 * ============================================
 * DASHBOARD - Panel de administración
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useEffect, useState } from 'react';
import { dashboardApi } from '../../../api';
import KpiCard from './KpiCard';
import RecentActivities from './RecentActivities';

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    estudiantes: { total: 0, activos: 0 },
    docentes: { total: 0, activos: 0 },
    cursos: { total: 0 },
    pagos: { total_pagos: 0, total_monto: 0 }
  });

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        const response = await dashboardApi.getGeneral();
        const data = response.data || response;
        setStats({
          estudiantes: data.estudiantes || { total: 0, activos: 0 },
          docentes: data.docentes || { total: 0, activos: 0 },
          cursos: data.cursos || { total: 0 },
          pagos: data.pagos || { total_pagos: 0, total_monto: 0 }
        });
      } catch (error) {
        console.error('Error loading dashboard:', error);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  const recentActivities = [
    { id: 1, type: 'student', title: 'Nuevo estudiante', description: 'Juan Pérez se ha matriculado', time: 'Hace 5 min' },
    { id: 2, type: 'payment', title: 'Pago registrado', description: 'Pago de pensión - María Gómez', time: 'Hace 15 min' },
    { id: 3, type: 'attendance', title: 'Asistencia registrada', description: '5 estudiantes presentes en clase', time: 'Hace 1 hora' },
    { id: 4, type: 'grade', title: 'Notas publicadas', description: 'Evaluación de Matemáticas publicada', time: 'Hace 2 horas' },
  ];

  if (loading) {
    return (
      <div className="dashboard-loading" role="status" aria-live="polite">
        <div className="spinner" />
        <span>Cargando dashboard...</span>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-stats">
        <KpiCard
          title="Total Estudiantes"
          value={stats.estudiantes.total || 0}
          icon="👨‍🎓"
          color="blue"
          subtitle={`${stats.estudiantes.activos || 0} activos`}
        />
        <KpiCard
          title="Total Docentes"
          value={stats.docentes.total || 0}
          icon="👨‍🏫"
          color="green"
          subtitle={`${stats.docentes.activos || 0} activos`}
        />
        <KpiCard
          title="Total Cursos"
          value={stats.cursos.total || 0}
          icon="📚"
          color="purple"
        />
        <KpiCard
          title="Ingresos Totales"
          value={`S/. ${(stats.pagos.total_monto || 0).toFixed(2)}`}
          icon="💰"
          color="orange"
          subtitle={`${stats.pagos.total_pagos || 0} pagos`}
          trend={{ isPositive: true, value: 12, label: 'vs mes anterior' }}
        />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-chart" role="img" aria-label="Distribución de estudiantes por grado">
          <div className="chart-title">📊 Distribución de Estudiantes por Grado</div>
          <div className="chart-container">
            {[
              { label: '1°', value: 15, color: '#10b981' },
              { label: '2°', value: 22, color: '#6366f1' },
              { label: '3°', value: 18, color: '#34d399' },
              { label: '4°', value: 12, color: '#fbbf24' },
              { label: '5°', value: 10, color: '#fb7185' },
              { label: '6°', value: 8, color: '#38bdf8' },
            ].map((item, index) => (
              <div key={index} className="chart-bar-group">
                <div className="chart-bar-wrapper">
                  <div 
                    className="chart-bar" 
                    style={{ 
                      height: `${(item.value / 22) * 200}px`,
                      background: item.color,
                      maxHeight: '200px',
                      minHeight: '20px',
                      borderRadius: '6px 6px 0 0',
                      transition: 'all 0.3s ease'
                    }}
                    aria-label={`${item.label}: ${item.value} estudiantes`}
                  />
                </div>
                <div className="bar-value">{item.value}</div>
                <div className="bar-label">{item.label}</div>
              </div>
            ))}
          </div>
        </div>

        <RecentActivities activities={recentActivities} />
      </div>

      <style>{`
        .dashboard-container {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-6);
        }
        .dashboard-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: var(--spacing-4);
        }
        .dashboard-grid {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: var(--spacing-6);
        }
        .dashboard-chart {
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          padding: var(--spacing-5);
          border: 1px solid var(--border-color);
          box-shadow: var(--shadow-sm);
        }
        .dashboard-chart:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .chart-title {
          font-size: var(--text-lg);
          font-weight: var(--font-weight-semibold);
          color: var(--text-primary);
          margin-bottom: var(--spacing-4);
        }
        .chart-container {
          display: flex;
          align-items: flex-end;
          justify-content: space-around;
          height: 250px;
          padding-top: var(--spacing-4);
        }
        .chart-bar-group {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--spacing-1);
          flex: 1;
        }
        .chart-bar-wrapper {
          display: flex;
          align-items: flex-end;
          height: 220px;
        }
        .chart-bar {
          width: 36px;
          transition: height 0.3s ease;
        }
        .chart-bar:hover {
          opacity: 0.8;
          transform: scale(1.05);
        }
        .bar-value {
          font-size: var(--text-sm);
          font-weight: var(--font-weight-semibold);
          color: var(--text-secondary);
        }
        .bar-label {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .dashboard-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          gap: var(--spacing-4);
          color: var(--text-secondary);
        }
        .dashboard-loading .spinner {
          width: 48px;
          height: 48px;
          border: 4px solid var(--border-color);
          border-top-color: var(--primary-500);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @media (max-width: 1024px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 768px) {
          .dashboard-stats {
            grid-template-columns: 1fr 1fr;
          }
          .chart-bar {
            width: 28px;
          }
        }
        @media (max-width: 480px) {
          .dashboard-stats {
            grid-template-columns: 1fr;
          }
          .chart-bar {
            width: 24px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .chart-bar {
            transition: none;
          }
          .chart-bar:hover {
            transform: none;
          }
          .dashboard-loading .spinner {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;