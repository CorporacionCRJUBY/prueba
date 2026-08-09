/**
 * ============================================
 * ADMIN DASHBOARD - Panel de administración
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { dashboardApi, estudiantesApi, pagosApi } from '../../api';
import KpiCard from '../../components/features/dashboard/KpiCard';
import RecentActivities from '../../components/features/dashboard/RecentActivities';
import { useFetch } from '../../hooks/useFetch';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const [recentActivities, setRecentActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);

  const { data: generalData, loading, error, refetch } = useFetch(
    () => dashboardApi.getGeneral(),
    { 
      enabled: true,
      showError: true,
      onError: (err) => {
        console.error('Error al cargar dashboard:', err);
        toast.error('Error al cargar datos del dashboard');
      }
    }
  );

  useEffect(() => {
    const loadRecentActivities = async () => {
      try {
        setActivitiesLoading(true);
        const activities = [];

        try {
          const estudiantesRes = await estudiantesApi.getAll({ 
            limit: 3, 
            sortBy: 'created_at', 
            sortOrder: 'DESC' 
          });
          const estudiantes = estudiantesRes.data?.data || estudiantesRes.data || [];
          
          estudiantes.forEach(est => {
            activities.push({
              type: 'student',
              title: 'Nuevo estudiante registrado',
              description: `${est.nombres} ${est.apellidos} - ${est.grado_nombre || 'Sin grado'}`,
              time: formatTimeAgo(est.created_at || new Date()),
              icon: '👨‍🎓'
            });
          });
        } catch (err) {
          console.log('No se pudieron cargar estudiantes recientes');
        }

        try {
          const pagosRes = await pagosApi.getAll({ 
            limit: 3, 
            sortBy: 'fecha_pago', 
            sortOrder: 'DESC' 
          });
          const pagos = pagosRes.data?.data || pagosRes.data || [];
          
          pagos.forEach(pago => {
            activities.push({
              type: 'payment',
              title: 'Pago registrado',
              description: `${pago.estudiante_nombre || 'Estudiante'} - S/. ${parseFloat(pago.monto || 0).toFixed(2)}`,
              time: formatTimeAgo(pago.fecha_pago || new Date()),
              icon: '💰'
            });
          });
        } catch (err) {
          console.log('No se pudieron cargar pagos recientes');
        }

        if (activities.length === 0) {
          activities.push({ 
            type: 'info', 
            title: 'Sistema iniciado', 
            description: 'El panel de administración está listo',
            time: 'Ahora',
            icon: '✅'
          });
        }

        activities.sort((a, b) => new Date(b.time) - new Date(a.time));
        setRecentActivities(activities.slice(0, 5));
        
      } catch (err) {
        console.error('Error al cargar actividades:', err);
        setRecentActivities([
          { 
            type: 'warning', 
            title: 'No se pudieron cargar actividades', 
            description: 'Verifica la conexión con el servidor',
            time: 'Ahora',
            icon: '⚠️'
          }
        ]);
      } finally {
        setActivitiesLoading(false);
      }
    };

    loadRecentActivities();
    const interval = setInterval(loadRecentActivities, 300000);
    return () => clearInterval(interval);
  }, []);

  const formatTimeAgo = (date) => {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now - past;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) {return 'Ahora';}
    if (diffMins < 60) {return `Hace ${diffMins} min`;}
    if (diffHours < 24) {return `Hace ${diffHours} horas`;}
    if (diffDays === 1) {return 'Ayer';}
    if (diffDays < 7) {return `Hace ${diffDays} días`;}
    return past.toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando dashboard..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-state" role="alert">
        <div style={{ fontSize: '48px', marginBottom: '16px' }} aria-hidden="true">⚠️</div>
        <h3>Error al cargar el dashboard</h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>{error}</p>
        <button 
          onClick={() => refetch()}
          className="btn btn-primary"
          aria-label="Reintentar carga del dashboard"
        >
          🔄 Reintentar
        </button>
      </div>
    );
  }

  const stats = {
    estudiantes: {
      total: Number(generalData?.estudiantes?.total || generalData?.data?.estudiantes?.total) || 0,
      activos: Number(generalData?.estudiantes?.activos || generalData?.data?.estudiantes?.activos) || 0
    },
    docentes: {
      total: Number(generalData?.docentes?.total || generalData?.data?.docentes?.total) || 0,
      activos: Number(generalData?.docentes?.activos || generalData?.data?.docentes?.activos) || 0
    },
    cursos: {
      total: Number(generalData?.cursos?.total || generalData?.data?.cursos?.total) || 0
    },
    pagos: {
      total_pagos: Number(generalData?.pagos?.total_pagos || generalData?.data?.pagos?.total_pagos) || 0,
      total_monto: Number(generalData?.pagos?.total_monto || generalData?.data?.pagos?.total_monto) || 0
    }
  };

  const formatMonto = (monto) => {
    const numero = Number(monto) || 0;
    return `S/. ${numero.toFixed(2)}`;
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-stats">
        <KpiCard
          title="Total Estudiantes"
          value={stats.estudiantes.total}
          icon="👨‍🎓"
          color="blue"
          subtitle={`${stats.estudiantes.activos} activos`}
        />
        <KpiCard
          title="Total Docentes"
          value={stats.docentes.total}
          icon="👨‍🏫"
          color="green"
          subtitle={`${stats.docentes.activos} activos`}
        />
        <KpiCard
          title="Total Cursos"
          value={stats.cursos.total}
          icon="📚"
          color="purple"
        />
        <KpiCard
          title="Ingresos Totales"
          value={formatMonto(stats.pagos.total_monto)}
          icon="💰"
          color="orange"
          subtitle={`${stats.pagos.total_pagos} pagos`}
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

        <RecentActivities 
          activities={recentActivities} 
          loading={activitiesLoading}
        />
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
        .error-state {
          padding: var(--spacing-8);
          text-align: center;
        }
        @media (prefers-reduced-motion: reduce) {
          .chart-bar {
            transition: none;
          }
          .chart-bar:hover {
            transform: none;
          }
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
      `}</style>
    </div>
  );
};

export default AdminDashboard;