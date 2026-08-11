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
        const estudianteRes = await estudiantesApi.getAll({ search: user?.email });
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
    'T': { label: 'Tardía', className: 'badge-warning', icon: '⏰' },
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
          title="Tardías"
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

    </div>
  );
};

export default EstudianteAsistencias;