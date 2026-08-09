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
        const estudianteRes = await estudiantesApi.getAll({ search: user?.username });
        const estudiante = estudianteRes.data?.[0];
        
        if (estudiante) {
          const evaluacionesRes = await evaluacionesApi.getAll();
          const notasData = evaluacionesRes.data || [];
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
        .estudiante-notas {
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
        .notas-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-2);
        }
        .nota-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-3) var(--spacing-4);
          background: var(--gray-50);
          border-radius: var(--radius-md);
          transition: all 0.3s ease;
        }
        .nota-item:hover {
          background: var(--gray-100);
        }
        @media (prefers-reduced-motion: reduce) {
          .nota-item {
            transition: none;
          }
          .nota-item:hover {
            background: var(--gray-50);
          }
        }
        .nota-info {
          display: flex;
          flex-direction: column;
        }
        .nota-curso {
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
        }
        .nota-curso-detalle {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .nota-valor-wrapper {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
        }
        .nota-valor {
          font-size: var(--text-xl);
          font-weight: var(--font-weight-bold);
        }
        .resumen-card {
          margin-top: var(--spacing-4);
        }
        .resumen-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
          gap: var(--spacing-3);
        }
        .resumen-item {
          padding: var(--spacing-3);
          border-radius: var(--radius-md);
          border: 2px solid var(--border-color);
          text-align: center;
          transition: all 0.3s ease;
        }
        .resumen-item:hover {
          transform: translateY(-2px);
        }
        @media (prefers-reduced-motion: reduce) {
          .resumen-item {
            transition: none;
          }
          .resumen-item:hover {
            transform: none;
          }
        }
        .resumen-item.aprobado {
          border-color: var(--success);
          background: var(--success-light);
        }
        .resumen-item.desaprobado {
          border-color: var(--error);
          background: var(--error-light);
        }
        .resumen-curso {
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
        }
        .resumen-promedio {
          font-size: var(--text-2xl);
          font-weight: var(--font-weight-bold);
        }
        .resumen-item.aprobado .resumen-promedio {
          color: var(--success);
        }
        .resumen-item.desaprobado .resumen-promedio {
          color: var(--error);
        }
        .resumen-count {
          font-size: var(--text-xs);
          color: var(--text-secondary);
          margin: var(--spacing-1) 0;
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
        .badge-error {
          background: var(--error-light);
          color: var(--error);
        }
        .badge-warning {
          background: var(--warning-light);
          color: var(--warning);
        }
        @media (max-width: 768px) {
          .estudiante-notas {
            padding: var(--spacing-4);
          }
          .dashboard-stats {
            grid-template-columns: 1fr 1fr;
          }
          .resumen-grid {
            grid-template-columns: 1fr 1fr;
          }
          .nota-item {
            flex-direction: column;
            align-items: flex-start;
            gap: var(--spacing-2);
          }
          .nota-valor-wrapper {
            width: 100%;
            justify-content: space-between;
          }
        }
        @media (max-width: 480px) {
          .dashboard-stats {
            grid-template-columns: 1fr;
          }
          .resumen-grid {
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
          .resumen-item {
            border: 2px solid var(--text-secondary);
          }
          .resumen-item.aprobado {
            border: 2px solid var(--text-primary);
          }
        }
      `}</style>
    </div>
  );
};

export default EstudianteNotas;