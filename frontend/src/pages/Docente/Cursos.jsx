/**
 * ============================================
 * DOCENTE CURSOS - Cursos del docente
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { cursosApi, docentesApi } from '../../api';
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
        // Find the docente record matching the current user by email
        const docentesRes = await docentesApi.getAll();
        const docentes = docentesRes.data || [];
        const myDocente = docentes.find(
          (d) => d.email === user?.email || d.numero_documento === user?.username || d.usuario_id === user?.id
        );
        const docenteId = myDocente?.id || user?.id;
        const response = await cursosApi.getAll({ docente_id: docenteId });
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

    </div>
  );
};

export default DocenteCursos;