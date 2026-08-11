/**
 * ============================================
 * ESTUDIANTE DASHBOARD - Panel del estudiante
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { estudiantesApi, asistenciasApi } from '../../api';
import KpiCard from '../../components/features/dashboard/KpiCard';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const EstudianteDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    estudiante: null,
    promedio: 0,
    asistencia: 0,
    cursosAprobados: 0,
    totalCursos: 0,
    totalAsistencias: 0,
    presentes: 0
  });
  const [asistenciasRecientes, setAsistenciasRecientes] = useState([]);
  const [notasRecientes, setNotasRecientes] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const estudianteRes = await estudiantesApi.getAll({ search: user?.email });
        const estudiante = estudianteRes.data?.[0];
        
        if (estudiante) {
          setData(prev => ({ ...prev, estudiante }));
          
          const asistenciasRes = await asistenciasApi.getAll({ estudiante_id: estudiante.id });
          const asistencias = asistenciasRes.data || [];
          
          const presentes = asistencias.filter(a => a.tipo === 'P').length;
          const totalAsistencias = asistencias.length;
          const asistenciaPorcentaje = totalAsistencias > 0 
            ? Math.round((presentes / totalAsistencias) * 100)
            : 0;
          
          setAsistenciasRecientes(asistencias.slice(0, 5));
          setData(prev => ({
            ...prev,
            totalAsistencias,
            presentes,
            asistencia: asistenciaPorcentaje
          }));

          setNotasRecientes([
            { curso: 'Matemática', nota: 17, estado: 'Aprobado' },
            { curso: 'Comunicación', nota: 16, estado: 'Aprobado' },
            { curso: 'Ciencia', nota: 18, estado: 'Aprobado' },
          ]);

          setData(prev => ({
            ...prev,
            promedio: 17.0,
            cursosAprobados: 5,
            totalCursos: 6
          }));
        }
      } catch (error) {
        console.error('Error al cargar datos:', error);
        toast.error('Error al cargar datos');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user]);

  const getIniciales = () => {
    if (!data.estudiante) {return 'E';}
    const { nombres, apellidos } = data.estudiante;
    return `${nombres?.[0] || ''}${apellidos?.[0] || ''}`.toUpperCase() || 'E';
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando panel estudiante..." />
      </div>
    );
  }

  return (
    <div className="estudiante-dashboard fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            👋 ¡Hola, {user?.nombres || 'Estudiante'}!
          </h1>
          <p className="page-subtitle">
            Panel de control académico - {new Date().toLocaleDateString('es-ES', { 
              weekday: 'long', 
              day: 'numeric', 
              month: 'long', 
              year: 'numeric' 
            })}
          </p>
        </div>
        <div className="user-badge">
          <div className="avatar">
            {getIniciales()}
          </div>
          <span>{data.estudiante?.grado_nombre || 'Sin grado'}</span>
        </div>
      </div>

      <div className="dashboard-stats">
        <KpiCard
          title="Promedio General"
          value={data.promedio.toFixed(1)}
          icon="📊"
          color="blue"
          subtitle={`${data.cursosAprobados}/${data.totalCursos} cursos aprobados`}
        />
        <KpiCard
          title="Asistencia"
          value={`${data.asistencia}%`}
          icon="✅"
          color={data.asistencia >= 80 ? 'green' : 'orange'}
          subtitle={`${data.presentes}/${data.totalAsistencias} presentes`}
        />
        <KpiCard
          title="Estado Académico"
          value="Regular"
          icon="🎓"
          color="purple"
          subtitle="Sin observaciones"
        />
        <KpiCard
          title="Comunicados"
          value="3"
          icon="📬"
          color="orange"
          subtitle="2 sin leer"
          trend={{ isPositive: false, value: 2, label: 'nuevos' }}
        />
      </div>

      <div className="dashboard-grid">
        <Card 
          title="📝 Calificaciones Recientes"
          subtitle="Últimas notas registradas"
          headerActions={
            <Link to="/estudiante/notas" className="btn btn-sm btn-secondary">
              Ver todas →
            </Link>
          }
        >
          {notasRecientes.length === 0 ? (
            <p className="empty-message">No hay notas registradas</p>
          ) : (
            <div className="notas-list">
              {notasRecientes.map((nota, index) => (
                <div key={index} className="nota-item">
                  <span className="nota-curso">{nota.curso}</span>
                  <div className="nota-info">
                    <span className="nota-valor" style={{ 
                      color: parseFloat(nota.nota) >= 13 ? 'var(--success)' : 'var(--error)'
                    }}>
                      {nota.nota}
                    </span>
                    <span className={`badge ${nota.estado === 'Aprobado' ? 'badge-success' : 'badge-danger'}`}>
                      {nota.estado}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card 
          title="✅ Asistencias Recientes"
          subtitle="Últimos registros de asistencia"
          headerActions={
            <Link to="/estudiante/asistencias" className="btn btn-sm btn-secondary">
              Ver todas →
            </Link>
          }
        >
          {asistenciasRecientes.length === 0 ? (
            <p className="empty-message">No hay registros de asistencia</p>
          ) : (
            <div className="asistencias-list">
              {asistenciasRecientes.map((asistencia, index) => (
                <div key={index} className="asistencia-item">
                  <div>
                    <div className="asistencia-curso">{asistencia.curso_nombre || 'Curso'}</div>
                    <div className="asistencia-fecha">{asistencia.fecha}</div>
                  </div>
                  <span className={`badge ${asistencia.tipo === 'P' ? 'badge-success' : 
                    asistencia.tipo === 'T' ? 'badge-warning' : 'badge-danger'}`}>
                    {asistencia.tipo === 'P' ? 'Presente' : 
                     asistencia.tipo === 'T' ? 'Tardía' : 
                     asistencia.tipo === 'FJ' ? 'Falta Justificada' : 'Falta Injustificada'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card 
        title="📅 Horario de Hoy"
        subtitle="Clases del día de hoy"
        headerActions={
          <Link to="/estudiante/horario" className="btn btn-sm btn-secondary">
            Ver completo →
          </Link>
        }
      >
        <div className="horario-grid">
          <div className="horario-item active">
            <div className="horario-hora">08:00 - 09:00</div>
            <div className="horario-materia">Matemática</div>
          </div>
          <div className="horario-item">
            <div className="horario-hora">09:00 - 10:00</div>
            <div className="horario-materia">Comunicación</div>
          </div>
          <div className="horario-item">
            <div className="horario-hora">10:00 - 11:00</div>
            <div className="horario-materia">Ciencia</div>
          </div>
          <div className="horario-item">
            <div className="horario-hora">11:00 - 12:00</div>
            <div className="horario-materia">Historia</div>
          </div>
        </div>
      </Card>

    </div>
  );
};

export default EstudianteDashboard;