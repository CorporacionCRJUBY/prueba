/**
 * ============================================
 * DOCENTE CURSOS - Cursos del docente
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { cursosApi } from '../../api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const DocenteCursos = () => {
  const { user } = useAuth();
  const [cursos, setCursos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [estudiantesPorCurso, setEstudiantesPorCurso] = useState({});

  useEffect(() => {
    const loadCursos = async () => {
      try {
        setLoading(true);
        const response = await cursosApi.getAll({ docente_id: user?.id });
        const cursosData = response.data || [];
        setCursos(cursosData);

        const estudiantesMap = {};
        for (const curso of cursosData) {
          try {
            const estudiantesRes = await cursosApi.getEstudiantes(curso.id);
            estudiantesMap[curso.id] = estudiantesRes.data || [];
          } catch (error) {
            estudiantesMap[curso.id] = [];
          }
        }
        setEstudiantesPorCurso(estudiantesMap);
      } catch (error) {
        console.error('Error al cargar cursos:', error);
        toast.error('Error al cargar cursos');
      } finally {
        setLoading(false);
      }
    };
    loadCursos();
  }, [user]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando cursos..." />
      </div>
    );
  }

  return (
    <div className="docente-cursos fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">📚 Mis Cursos</h1>
          <p className="page-subtitle">Cursos asignados para el período actual</p>
        </div>
        <div className="page-actions">
          <span className="total-badge">Total: {cursos.length} cursos</span>
        </div>
      </div>

      {cursos.length === 0 ? (
        <Card>
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">📭</div>
            <h3>No tienes cursos asignados</h3>
            <p>Comunícate con el coordinador académico para la asignación de cursos.</p>
          </div>
        </Card>
      ) : (
        <div className="cursos-grid">
          {cursos.map((curso) => {
            const estudiantes = estudiantesPorCurso[curso.id] || [];
            return (
              <Card 
                key={curso.id} 
                title={curso.nombre}
                subtitle={`Código: ${curso.codigo}`}
                headerActions={
                  <Link to={`/docente/cursos/${curso.id}`}>
                    <Button variant="secondary" size="sm">
                      📖 Ver detalle
                    </Button>
                  </Link>
                }
                className="curso-card"
              >
                <div className="curso-info">
                  <div className="curso-info-item">
                    <span className="curso-info-label">Grado</span>
                    <span className="curso-info-value">{curso.grado_nombre || 'Sin asignar'}</span>
                  </div>
                  <div className="curso-info-item">
                    <span className="curso-info-label">Horas semanales</span>
                    <span className="curso-info-value">{curso.horas_semanales || 4} horas</span>
                  </div>
                  <div className="curso-info-item">
                    <span className="curso-info-label">Estudiantes</span>
                    <span className="curso-info-value">{estudiantes.length} estudiantes</span>
                  </div>
                  {curso.descripcion && (
                    <div className="curso-info-item curso-descripcion">
                      <span className="curso-info-label">Descripción</span>
                      <p>{curso.descripcion}</p>
                    </div>
                  )}
                  <div className="curso-actions">
                    <Link to={`/docente/asistencias?curso=${curso.id}`}>
                      <Button variant="primary" size="sm">
                        ✅ Asistencia
                      </Button>
                    </Link>
                    <Link to={`/docente/evaluaciones?curso=${curso.id}`}>
                      <Button variant="secondary" size="sm">
                        📝 Evaluaciones
                      </Button>
                    </Link>
                    <Link to={`/docente/cursos/${curso.id}/estudiantes`}>
                      <Button variant="secondary" size="sm">
                        👨‍🎓 Estudiantes
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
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
        .docente-cursos {
          padding: var(--spacing-6);
        }
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: var(--spacing-6);
          flex-wrap: wrap;
          gap: var(--spacing-4);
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
        .total-badge {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          background: var(--gray-100);
          padding: var(--spacing-1) var(--spacing-3);
          border-radius: var(--radius-full);
        }
        .empty-state {
          text-align: center;
          padding: var(--spacing-8) 0;
        }
        .empty-state .empty-icon {
          font-size: var(--text-4xl);
          margin-bottom: var(--spacing-4);
        }
        .empty-state h3 {
          font-size: var(--text-xl);
          color: var(--text-primary);
          margin: 0 0 var(--spacing-2);
        }
        .empty-state p {
          color: var(--text-secondary);
          margin: 0;
        }
        .cursos-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
          gap: var(--spacing-5);
        }
        .curso-card {
          transition: all 0.3s ease;
        }
        .curso-card:hover {
          transform: translateY(-4px);
          box-shadow: var(--shadow-md);
        }
        @media (prefers-reduced-motion: reduce) {
          .curso-card {
            transition: none;
          }
          .curso-card:hover {
            transform: none;
          }
        }
        .curso-info {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-2);
        }
        .curso-info-item {
          display: flex;
          justify-content: space-between;
          padding: var(--spacing-1) 0;
          border-bottom: 1px solid var(--border-color);
        }
        .curso-info-item:last-child {
          border-bottom: none;
        }
        .curso-info-label {
          color: var(--text-secondary);
          font-size: var(--text-sm);
        }
        .curso-info-value {
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
          font-size: var(--text-sm);
        }
        .curso-descripcion {
          flex-direction: column;
          gap: var(--spacing-1);
        }
        .curso-descripcion p {
          margin: 0;
          font-size: var(--text-sm);
          color: var(--text-secondary);
        }
        .curso-actions {
          display: flex;
          gap: var(--spacing-2);
          flex-wrap: wrap;
          margin-top: var(--spacing-3);
          padding-top: var(--spacing-3);
          border-top: 1px solid var(--border-color);
        }
        @media (max-width: 768px) {
          .docente-cursos {
            padding: var(--spacing-4);
          }
          .cursos-grid {
            grid-template-columns: 1fr;
          }
          .page-header {
            flex-direction: column;
            align-items: stretch;
          }
        }
        @media (prefers-contrast: high) {
          .curso-card {
            border: 2px solid var(--text-secondary);
          }
          .curso-card:hover {
            border-color: var(--text-primary);
          }
        }
      `}</style>
    </div>
  );
};

export default DocenteCursos;