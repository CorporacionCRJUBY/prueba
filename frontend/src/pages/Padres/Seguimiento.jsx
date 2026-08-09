/**
 * ============================================
 * PADRES SEGUIMIENTO - Seguimiento académico
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import Card from '../../components/common/Card';
import KpiCard from '../../components/features/dashboard/KpiCard';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const PadresSeguimiento = () => {
  const { user } = useAuth();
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
          { curso: 'Matemática', nota: 17, estado: 'Aprobado', bimestre: 'I' },
          { curso: 'Comunicación', nota: 16, estado: 'Aprobado', bimestre: 'I' },
          { curso: 'Ciencia', nota: 18, estado: 'Aprobado', bimestre: 'I' },
          { curso: 'Historia', nota: 15, estado: 'Aprobado', bimestre: 'I' },
          { curso: 'Arte', nota: 14, estado: 'Aprobado', bimestre: 'I' },
          { curso: 'Inglés', nota: 12, estado: 'En recuperación', bimestre: 'I' },
        ]);

        setAsistencias([
          { fecha: '2025-03-10', curso: 'Matemática', estado: 'Presente' },
          { fecha: '2025-03-10', curso: 'Comunicación', estado: 'Presente' },
          { fecha: '2025-03-11', curso: 'Ciencia', estado: 'Tardanza' },
          { fecha: '2025-03-11', curso: 'Historia', estado: 'Presente' },
        ]);
      } catch (error) {
        console.error('Error al cargar datos:', error);
        toast.error('Error al cargar datos');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user]);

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
    if (nota >= 13) {return { label: 'Aprobado', className: 'badge-success' };}
    if (nota >= 11) {return { label: 'Recuperación', className: 'badge-warning' };}
    return { label: 'Desaprobado', className: 'badge-danger' };
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando seguimiento..." />
      </div>
    );
  }

  const promedio = calcularPromedio();

  return (
    <div className="padres-seguimiento fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">📊 Seguimiento Académico</h1>
          <p className="page-subtitle">Monitoreo del rendimiento de tus hijos</p>
        </div>
      </div>

      <div className="child-selector">
        {children.map((child) => (
          <button
            key={child.id}
            className={`child-btn ${selectedChild?.id === child.id ? 'active' : ''}`}
            onClick={() => {
              setSelectedChild(child);
              // Aquí se cargarían los datos del hijo seleccionado
            }}
            aria-label={`Seleccionar ${child.nombres} ${child.apellidos}`}
          >
            {child.nombres} {child.apellidos}
          </button>
        ))}
      </div>

      {selectedChild && (
        <>
          <div className="info-grid">
            <Card title="👤 Información del Estudiante" className="info-card">
              <div className="info-list">
                <div><strong>Nombre:</strong> {selectedChild.nombres} {selectedChild.apellidos}</div>
                <div><strong>Grado:</strong> {selectedChild.grado}</div>
                <div><strong>Sección:</strong> {selectedChild.seccion}</div>
                <div>
                  <strong>Estado:</strong> 
                  <span className={`badge ${promedio >= 13 ? 'badge-success' : 'badge-warning'}`}>
                    {promedio >= 13 ? 'Regular' : 'En recuperación'}
                  </span>
                </div>
              </div>
            </Card>

            <Card title="📈 Resumen Académico" className="info-card">
              <div className="resumen-stats">
                <div className="resumen-stat">
                  <div className="resumen-value">{promedio.toFixed(1)}</div>
                  <div className="resumen-label">Promedio</div>
                </div>
                <div className="resumen-stat">
                  <div className="resumen-value">{notas.filter(n => n.estado === 'Aprobado').length}</div>
                  <div className="resumen-label">Aprobados</div>
                </div>
                <div className="resumen-stat">
                  <div className="resumen-value">{notas.filter(n => n.estado === 'En recuperación').length}</div>
                  <div className="resumen-label">Recuperación</div>
                </div>
                <div className="resumen-stat">
                  <div className="resumen-value">{notas.filter(n => n.estado === 'Desaprobado').length}</div>
                  <div className="resumen-label">Desaprobados</div>
                </div>
              </div>
            </Card>
          </div>

          <Card title="📝 Calificaciones por Curso" className="notas-card">
            <div className="notas-list">
              {notas.map((nota, index) => {
                const status = getNotaStatus(nota.nota);
                return (
                  <div key={index} className="nota-item">
                    <div className="nota-curso">{nota.curso}</div>
                    <div className="nota-bimestre">Bimestre {nota.bimestre}</div>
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

          <Card title="✅ Últimas Asistencias" className="asistencias-card">
            <div className="asistencias-list">
              {asistencias.map((asistencia, index) => (
                <div key={index} className="asistencia-item">
                  <div>
                    <div className="asistencia-curso">{asistencia.curso}</div>
                    <div className="asistencia-fecha">{asistencia.fecha}</div>
                  </div>
                  <span className={`badge ${asistencia.estado === 'Presente' ? 'badge-success' : 'badge-warning'}`}>
                    {asistencia.estado}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card title="💡 Recomendaciones" className="recomendaciones-card">
            <div className="recomendacion fortaleza">
              <div className="recomendacion-icon">✅</div>
              <div>
                <div className="recomendacion-titulo">Fortalezas</div>
                <p>{selectedChild.nombres} tiene un buen rendimiento en Matemática, Ciencia y Comunicación.</p>
              </div>
            </div>
            <div className="recomendacion mejora">
              <div className="recomendacion-icon">📈</div>
              <div>
                <div className="recomendacion-titulo">Áreas de mejora</div>
                <p>Se recomienda reforzar los temas de Historia e Inglés. Programar sesiones de estudio adicional.</p>
              </div>
            </div>
          </Card>
        </>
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
        .padres-seguimiento {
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
        .child-selector {
          display: flex;
          gap: var(--spacing-2);
          margin-bottom: var(--spacing-4);
          flex-wrap: wrap;
        }
        .child-btn {
          padding: var(--spacing-2) var(--spacing-4);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          background: var(--bg-card);
          cursor: pointer;
          font-family: var(--font-family);
          font-size: var(--text-sm);
          color: var(--text-primary);
          transition: all 0.3s ease;
          min-height: 44px;
        }
        .child-btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .child-btn.active {
          border-color: var(--primary-500);
          background: var(--primary-50);
          font-weight: var(--font-weight-semibold);
        }
        .child-btn:hover:not(.active) {
          background: var(--gray-50);
        }
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--spacing-4);
          margin-bottom: var(--spacing-4);
        }
        .info-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-1);
        }
        .resumen-stats {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--spacing-3);
        }
        .resumen-stat {
          text-align: center;
          padding: var(--spacing-2);
          background: var(--gray-50);
          border-radius: var(--radius-md);
        }
        .resumen-value {
          font-size: var(--text-2xl);
          font-weight: var(--font-weight-bold);
          color: var(--text-primary);
        }
        .resumen-label {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .notas-card,
        .asistencias-card,
        .recomendaciones-card {
          margin-top: var(--spacing-4);
        }
        .notas-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-2);
        }
        .nota-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
          padding: var(--spacing-2) var(--spacing-3);
          background: var(--gray-50);
          border-radius: var(--radius-md);
        }
        .nota-curso {
          flex: 1;
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
        }
        .nota-bimestre {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .nota-valor {
          font-size: var(--text-lg);
          font-weight: var(--font-weight-bold);
          min-width: 36px;
          text-align: center;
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
          padding: var(--spacing-2) var(--spacing-3);
          background: var(--gray-50);
          border-radius: var(--radius-md);
        }
        .asistencia-curso {
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
        }
        .asistencia-fecha {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .recomendacion {
          display: flex;
          gap: var(--spacing-3);
          padding: var(--spacing-3);
          border-radius: var(--radius-md);
          margin-bottom: var(--spacing-3);
        }
        .recomendacion:last-child {
          margin-bottom: 0;
        }
        .recomendacion-icon {
          font-size: var(--text-2xl);
          flex-shrink: 0;
        }
        .recomendacion-titulo {
          font-weight: var(--font-weight-semibold);
          color: var(--text-primary);
        }
        .recomendacion p {
          margin: var(--spacing-1) 0 0;
          font-size: var(--text-sm);
          color: var(--text-secondary);
        }
        .fortaleza {
          background: var(--success-light);
          border-left: 4px solid var(--success);
        }
        .mejora {
          background: var(--warning-light);
          border-left: 4px solid var(--warning);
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
        .badge-warning {
          background: var(--warning-light);
          color: var(--warning);
        }
        .badge-danger {
          background: var(--error-light);
          color: var(--error);
        }
        @media (max-width: 768px) {
          .padres-seguimiento {
            padding: var(--spacing-4);
          }
          .info-grid {
            grid-template-columns: 1fr;
          }
          .resumen-stats {
            grid-template-columns: 1fr 1fr;
          }
          .nota-item {
            flex-wrap: wrap;
            gap: var(--spacing-1);
          }
          .nota-curso {
            flex: 1 1 100%;
          }
          .child-selector {
            flex-direction: column;
          }
        }
        @media (max-width: 480px) {
          .resumen-stats {
            grid-template-columns: 1fr 1fr;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .child-btn {
            transition: none;
          }
        }
        @media (prefers-contrast: high) {
          .child-btn {
            border: 2px solid var(--text-secondary);
          }
          .child-btn.active {
            border: 2px solid var(--text-primary);
          }
          .child-btn:focus-visible {
            outline: 3px solid var(--text-primary);
            outline-offset: 3px;
          }
          .fortaleza {
            border-left: 4px solid var(--text-primary);
          }
          .mejora {
            border-left: 4px solid var(--text-primary);
          }
        }
      `}</style>
    </div>
  );
};

export default PadresSeguimiento;