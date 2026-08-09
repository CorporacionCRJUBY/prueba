/**
 * ============================================
 * DOCENTE DASHBOARD - Panel del docente
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { cursosApi, asistenciasApi } from '../../api';
import KpiCard from '../../components/features/dashboard/KpiCard';
import Spinner from '../../components/common/Spinner';
import Card from '../../components/common/Card';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const DocenteDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    cursos: 0,
    estudiantes: 0,
    evaluacionesPendientes: 0,
    asistenciaPromedio: 0
  });
  const [cursos, setCursos] = useState([]);
  const [actividadesRecientes, setActividadesRecientes] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const cursosRes = await cursosApi.getAll({ docente_id: user?.id });
        const cursosData = cursosRes.data || [];
        setCursos(cursosData);
        
        let totalEstudiantes = 0;
        let totalAsistencias = 0;
        let asistenciasPresentes = 0;

        for (const curso of cursosData) {
          const estudiantesRes = await cursosApi.getEstudiantes(curso.id);
          const estudiantes = estudiantesRes.data || [];
          totalEstudiantes += estudiantes.length;

          const asistenciasRes = await asistenciasApi.getAll({ curso_id: curso.id });
          const asistencias = asistenciasRes.data || [];
          totalAsistencias += asistencias.length;
          asistenciasPresentes += asistencias.filter(a => a.tipo === 'P').length;
        }

        const asistenciaPromedio = totalAsistencias > 0 
          ? Math.round((asistenciasPresentes / totalAsistencias) * 100)
          : 0;

        setStats({
          cursos: cursosData.length,
          estudiantes: totalEstudiantes,
          evaluacionesPendientes: 5,
          asistenciaPromedio: asistenciaPromedio
        });

        setActividadesRecientes([
          { 
            id: 1, 
            title: 'Clase de Matemáticas', 
            description: 'Unidad 3 - Fracciones', 
            time: 'Hoy, 10:00 AM',
            icon: '📐',
            curso: cursosData[0]?.nombre || 'Curso'
          },
          { 
            id: 2, 
            title: 'Evaluación programada', 
            description: 'Examen parcial de Comunicación', 
            time: 'Mañana, 8:00 AM',
            icon: '📝',
            curso: cursosData[1]?.nombre || 'Curso'
          },
          { 
            id: 3, 
            title: 'Reunión de coordinación', 
            description: 'Planificación académica', 
            time: 'Viernes, 3:00 PM',
            icon: '📅',
            curso: 'Coordinación'
          }
        ]);

      } catch (error) {
        console.error('Error al cargar datos del docente:', error);
        toast.error('Error al cargar datos');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando panel docente..." />
      </div>
    );
  }

  return (
    <div className="docente-dashboard fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            👨‍🏫 ¡Bienvenido, {user?.nombres || 'Docente'}!
          </h1>
          <p className="page-subtitle">
            Panel de control del docente - {new Date().toLocaleDateString('es-ES', { 
              weekday: 'long', 
              day: 'numeric', 
              month: 'long', 
              year: 'numeric' 
            })}
          </p>
        </div>
      </div>

      <div className="dashboard-stats">
        <KpiCard
          title="Mis Cursos"
          value={stats.cursos}
          icon="📚"
          color="blue"
          subtitle="Asignados este período"
        />
        <KpiCard
          title="Estudiantes"
          value={stats.estudiantes}
          icon="👨‍🎓"
          color="green"
          subtitle="En total"
        />
        <KpiCard
          title="Evaluaciones Pendientes"
          value={stats.evaluacionesPendientes}
          icon="📝"
          color="orange"
          subtitle="Por calificar"
        />
        <KpiCard
          title="Asistencia Promedio"
          value={`${stats.asistenciaPromedio}%`}
          icon="✅"
          color="purple"
          subtitle="General"
        />
      </div>

      <div className="dashboard-grid">
        <Card 
          title="📚 Mis Cursos" 
          subtitle="Cursos asignados para el período actual"
          headerActions={
            <Link to="/docente/cursos" className="btn btn-sm btn-secondary">
              Ver todos →
            </Link>
          }
        >
          {cursos.length === 0 ? (
            <p className="empty-message">No tienes cursos asignados</p>
          ) : (
            <div className="cursos-grid">
              {cursos.slice(0, 4).map((curso) => (
                <div key={curso.id} className="curso-card">
                  <h4>{curso.nombre}</h4>
                  <p>{curso.grado_nombre || 'Sin grado'}</p>
                  <span className="curso-hours">{curso.horas_semanales || 4} horas/semana</span>
                </div>
              ))}
              {cursos.length > 4 && (
                <div className="curso-card-more">
                  +{cursos.length - 4} más
                </div>
              )}
            </div>
          )}
        </Card>

        <Card 
          title="📋 Actividades Recientes"
          subtitle="Tu agenda de los próximos días"
        >
          {actividadesRecientes.length === 0 ? (
            <p className="empty-message">No hay actividades programadas</p>
          ) : (
            <div className="activities-list">
              {actividadesRecientes.map((actividad) => (
                <div key={actividad.id} className="activity-item">
                  <span className="activity-icon">{actividad.icon}</span>
                  <div className="activity-content">
                    <div className="activity-title">{actividad.title}</div>
                    <div className="activity-description">
                      {actividad.description} • {actividad.curso}
                    </div>
                  </div>
                  <span className="activity-time">{actividad.time}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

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
        .docente-dashboard {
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
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: var(--spacing-4);
          margin-bottom: var(--spacing-6);
        }
        .dashboard-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--spacing-6);
        }
        .cursos-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
          gap: var(--spacing-3);
        }
        .curso-card {
          padding: var(--spacing-3);
          background: var(--gray-50);
          border-radius: var(--radius-md);
          border: 1px solid var(--border-color);
        }
        .curso-card h4 {
          margin: 0;
          font-size: var(--text-base);
          color: var(--text-primary);
        }
        .curso-card p {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          margin: var(--spacing-1) 0 var(--spacing-2);
        }
        .curso-hours {
          font-size: var(--text-xs);
          color: var(--text-secondary);
          background: var(--gray-200);
          padding: 2px 10px;
          border-radius: var(--radius-full);
        }
        .curso-card-more {
          padding: var(--spacing-3);
          border-radius: var(--radius-md);
          border: 1px dashed var(--border-color);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-secondary);
          font-size: var(--text-sm);
        }
        .empty-message {
          color: var(--text-secondary);
          text-align: center;
          padding: var(--spacing-6) 0;
          margin: 0;
        }
        .activities-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-2);
        }
        .activity-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
          padding: var(--spacing-2) var(--spacing-3);
          background: var(--gray-50);
          border-radius: var(--radius-md);
        }
        .activity-icon {
          font-size: var(--text-xl);
        }
        .activity-content {
          flex: 1;
        }
        .activity-title {
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
          font-size: var(--text-sm);
        }
        .activity-description {
          font-size: var(--text-sm);
          color: var(--text-secondary);
        }
        .activity-time {
          font-size: var(--text-xs);
          color: var(--text-secondary);
          background: var(--gray-200);
          padding: 2px 10px;
          border-radius: var(--radius-full);
          white-space: nowrap;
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
          .docente-dashboard {
            padding: var(--spacing-4);
          }
          .cursos-grid {
            grid-template-columns: 1fr;
          }
          .activity-item {
            flex-wrap: wrap;
          }
          .activity-time {
            width: 100%;
            text-align: left;
          }
        }
        @media (max-width: 480px) {
          .dashboard-stats {
            grid-template-columns: 1fr;
          }
        }
        @media (prefers-contrast: high) {
          .curso-card {
            border: 2px solid var(--text-secondary);
          }
          .curso-card-more {
            border: 2px dashed var(--text-secondary);
          }
        }
      `}</style>
    </div>
  );
};

export default DocenteDashboard;