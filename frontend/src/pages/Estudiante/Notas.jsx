/**
 * ============================================
 * ESTUDIANTE NOTAS - Consulta de notas
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { estudiantesApi, evaluacionesApi } from '../../api';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import KpiCard from '../../components/features/dashboard/KpiCard';
import toast from 'react-hot-toast';

const EstudianteNotas = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notas, setNotas] = useState([]);
  const [promedioGeneral, setPromedioGeneral] = useState(0);
  const [cursosAprobados, setCursosAprobados] = useState(0);
  const [cursosDesaprobados, setCursosDesaprobados] = useState(0);
  const [selectedCurso, setSelectedCurso] = useState('todos');

  useEffect(() => {
    const loadNotas = async () => {
      try {
        setLoading(true);
        const estudianteRes = await estudiantesApi.getAll({ search: user?.email });
        const estudiante = estudianteRes.data?.[0];
        
        if (estudiante) {
          const notasRes = await evaluacionesApi.getNotasByEstudiante(estudiante.id);
          const notasData = notasRes.data || [];
          setNotas(notasData);
          
          const notasValidas = notasData.filter(n => n.nota !== null && n.nota !== undefined);
          if (notasValidas.length > 0) {
            const suma = notasValidas.reduce((acc, n) => acc + parseFloat(n.nota), 0);
            setPromedioGeneral(suma / notasValidas.length);
            
            const aprobados = notasValidas.filter(n => parseFloat(n.nota) >= 13).length;
            const desaprobados = notasValidas.filter(n => parseFloat(n.nota) < 13).length;
            setCursosAprobados(aprobados);
            setCursosDesaprobados(desaprobados);
          }
        }
      } catch (error) {
        console.error('Error al cargar notas:', error);
        toast.error('Error al cargar notas');
      } finally {
        setLoading(false);
      }
    };
    loadNotas();
  }, [user]);

  const notasPorCurso = notas.reduce((acc, nota) => {
    const curso = nota.curso_nombre || 'Sin curso';
    if (!acc[curso]) {acc[curso] = [];}
    acc[curso].push(nota);
    return acc;
  }, {});

  const cursos = Object.keys(notasPorCurso);
  const notasFiltradas = selectedCurso === 'todos' 
    ? notas 
    : notas.filter(n => n.curso_nombre === selectedCurso);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando notas..." />
      </div>
    );
  }

  const getNotaColor = (nota) => {
    const num = parseFloat(nota);
    if (num >= 18) {return 'var(--success)';}
    if (num >= 14) {return 'var(--primary)';}
    if (num >= 11) {return 'var(--warning)';}
    return 'var(--error)';
  };

  const getNotaStatus = (nota) => {
    const num = parseFloat(nota);
    if (num >= 13) {return { label: 'Aprobado', className: 'badge-success' };}
    if (num >= 11) {return { label: 'En recuperación', className: 'badge-warning' };}
    return { label: 'Desaprobado', className: 'badge-error' };
  };

  return (
    <div className="estudiante-notas fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">📝 Mis Notas</h1>
          <p className="page-subtitle">Calificaciones obtenidas en el período actual</p>
        </div>
      </div>

      <div className="dashboard-stats">
        <KpiCard
          title="Promedio General"
          value={promedioGeneral.toFixed(2)}
          icon="📊"
          color="blue"
        />
        <KpiCard
          title="Cursos Aprobados"
          value={cursosAprobados}
          icon="✅"
          color="green"
        />
        <KpiCard
          title="Cursos Desaprobados"
          value={cursosDesaprobados}
          icon="❌"
          color="red"
        />
        <KpiCard
          title="Total Evaluaciones"
          value={notas.length}
          icon="📝"
          color="purple"
        />
      </div>

      {cursos.length > 0 && (
        <div className="filter-bar">
          <span className="filter-label">Filtrar por curso:</span>
          <button
            className={`filter-btn ${selectedCurso === 'todos' ? 'active' : ''}`}
            onClick={() => setSelectedCurso('todos')}
            aria-label="Mostrar todas las notas"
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

      <Card title="Detalle de Notas">
        {notasFiltradas.length === 0 ? (
          <p className="empty-message">
            {selectedCurso === 'todos' 
              ? 'No hay notas registradas' 
              : `No hay notas para el curso ${selectedCurso}`}
          </p>
        ) : (
          <div className="notas-list">
            {notasFiltradas.map((nota, index) => {
              const status = getNotaStatus(nota.nota);
              return (
                <div key={index} className="nota-item">
                  <div className="nota-info">
                    <div className="nota-curso">{nota.evaluacion_nombre || 'Evaluación'}</div>
                    <div className="nota-curso-detalle">{nota.curso_nombre || 'Sin curso'}</div>
                  </div>
                  <div className="nota-valor-wrapper">
                    <span className="nota-valor" style={{ color: getNotaColor(nota.nota) }}>
                      {nota.nota !== null && nota.nota !== undefined 
                        ? Number(nota.nota).toFixed(2) 
                        : '—'}
                    </span>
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

      {cursos.length > 1 && (
        <Card title="📊 Resumen por Curso" className="resumen-card">
          <div className="resumen-grid">
            {cursos.map((curso) => {
              const notasCurso = notasPorCurso[curso] || [];
              const notasValidas = notasCurso.filter(n => n.nota !== null);
              const promedio = notasValidas.length > 0 
                ? notasValidas.reduce((acc, n) => acc + parseFloat(n.nota), 0) / notasValidas.length
                : 0;
              const aprobado = promedio >= 13;
              
              return (
                <div key={curso} className={`resumen-item ${aprobado ? 'aprobado' : 'desaprobado'}`}>
                  <div className="resumen-curso">{curso}</div>
                  <div className="resumen-promedio">{promedio.toFixed(1)}</div>
                  <div className="resumen-count">{notasValidas.length} evaluaciones</div>
                  <span className={`badge ${aprobado ? 'badge-success' : 'badge-error'}`}>
                    {aprobado ? '✅ Aprobado' : '❌ Desaprobado'}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

    </div>
  );
};

export default EstudianteNotas;