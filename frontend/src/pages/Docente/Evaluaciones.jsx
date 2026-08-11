/**
 * ============================================
 * DOCENTE EVALUACIONES - Evaluaciones del docente
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { evaluacionesApi, cursosApi, docentesApi } from '../../api';
import Input from '../../components/common/Input';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';
import { useSearchParams, useNavigate } from 'react-router-dom';

const DocenteEvaluaciones = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const cursoIdParam = searchParams.get('curso');

  const [evaluaciones, setEvaluaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedEvaluacion, setSelectedEvaluacion] = useState(null);
  const [notas, setNotas] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [stats, setStats] = useState({ total: 0, publicadas: 0, pendientes: 0 });
  const [estudiantesCurso, setEstudiantesCurso] = useState([]);
  const [notasForm, setNotasForm] = useState({}); // { [estudiante_id]: { nota, comentario } }
  const [savingNotas, setSavingNotas] = useState(false);

  useEffect(() => {
    const loadEvaluaciones = async () => {
      try {
        setLoading(true);
        // Find the docente record matching the current user by email
        const docentesRes = await docentesApi.getAll();
        const docentes = docentesRes.data || [];
        const myDocente = docentes.find(
          (d) => d.email === user?.email || d.numero_documento === user?.username || d.usuario_id === user?.id
        );
        const docenteId = myDocente?.id || user?.id;
        const cursosRes = await cursosApi.getAll({ docente_id: docenteId });
        const cursosData = cursosRes.data || [];
        setCursos(cursosData);
        const cursosIds = cursosData.map(c => c.id);
        
        const allEvaluaciones = [];
        for (const cursoId of cursosIds) {
          try {
            const response = await evaluacionesApi.getAll({ curso_id: cursoId });
            const evaluacionesData = response.data || [];
            allEvaluaciones.push(...evaluacionesData);
          } catch (error) {
            console.log(`Error cargando evaluaciones del curso ${cursoId}`);
          }
        }
        setEvaluaciones(allEvaluaciones);

        const publicadas = allEvaluaciones.filter(e => e.estado === 'PUBLICADA').length;
        const pendientes = allEvaluaciones.filter(e => e.estado === 'PENDIENTE').length;
        setStats({
          total: allEvaluaciones.length,
          publicadas,
          pendientes
        });

        if (cursoIdParam) {
          const filtered = allEvaluaciones.filter(e => e.curso_id === parseInt(cursoIdParam));
          if (filtered.length > 0) {
            setEvaluaciones(filtered);
          }
        }
      } catch (error) {
        console.error('Error al cargar evaluaciones:', error);
        toast.error('Error al cargar evaluaciones');
      } finally {
        setLoading(false);
      }
    };
    loadEvaluaciones();
  }, [user, cursoIdParam]);

  const handleVerNotas = async (id) => {
    try {
      const evaluacion = evaluaciones.find(e => e.id === id);
      setSelectedEvaluacion(evaluacion);

      const [notasRes, estudiantesRes] = await Promise.all([
        evaluacionesApi.getNotas(id),
        evaluacion?.curso_id ? cursosApi.getEstudiantes(evaluacion.curso_id) : Promise.resolve({ data: [] }),
      ]);

      const notasData = notasRes.data || [];
      const estudiantesData = estudiantesRes.data || [];

      setNotas(notasData);
      setEstudiantesCurso(estudiantesData);

      // Precargar el formulario con las notas ya registradas
      const formInicial = {};
      estudiantesData.forEach((est) => {
        const notaExistente = notasData.find((n) => n.estudiante_id === est.id);
        formInicial[est.id] = {
          nota: notaExistente?.nota ?? '',
          comentario: notaExistente?.comentario ?? '',
        };
      });
      setNotasForm(formInicial);

      setShowModal(true);
    } catch (error) {
      console.error('Error al cargar notas:', error);
      toast.error('Error al cargar notas');
    }
  };

  const handleNotaChange = (estudianteId, field, value) => {
    setNotasForm((prev) => ({
      ...prev,
      [estudianteId]: {
        ...prev[estudianteId],
        [field]: value,
      },
    }));
  };

  const handlePublicarEvaluacion = async () => {
    if (!selectedEvaluacion) return;
    if (window.confirm('¿Estás seguro de publicar las notas? Una vez publicadas, no podrás editarlas.')) {
      try {
        setSavingNotas(true);
        // We will call the publicate endpoint
        await evaluacionesApi.publicar(selectedEvaluacion.id);
        toast.success('Evaluación publicada exitosamente');
        setShowModal(false);
        loadData();
      } catch (error) {
        toast.error('Error al publicar la evaluación');
      } finally {
        setSavingNotas(false);
      }
    }
  };

  const handleGuardarNotas = async () => {
    if (!selectedEvaluacion) return;

    const notasAEnviar = Object.entries(notasForm)
      .filter(([, val]) => val.nota !== '' && val.nota !== null && val.nota !== undefined)
      .map(([estudiante_id, val]) => ({
        estudiante_id: Number(estudiante_id),
        nota: Number(val.nota),
        comentario: val.comentario || undefined,
      }));

    if (notasAEnviar.length === 0) {
      toast.error('Ingresa al menos una nota antes de guardar');
      return;
    }

    try {
      setSavingNotas(true);
      const response = await evaluacionesApi.registrarNotas(selectedEvaluacion.id, notasAEnviar);
      if (response.errors?.length) {
        response.errors.forEach((err) =>
          toast.error(`Estudiante ${err.estudiante_id}: ${err.message}`)
        );
      }
      if (response.data?.length) {
        toast.success(response.message || 'Notas registradas exitosamente');
        const notasActualizadas = await evaluacionesApi.getNotas(selectedEvaluacion.id);
        setNotas(notasActualizadas.data || []);
      }
    } catch (error) {
      console.error('Error al guardar notas:', error);
      toast.error(error?.message || 'Error al guardar las notas');
    } finally {
      setSavingNotas(false);
    }
  };

  const handlePublicar = async (id) => {
    if (!window.confirm('¿Estás seguro de publicar esta evaluación? Los estudiantes podrán ver sus notas.')) {return;}
    try {
      await evaluacionesApi.publicar(id);
      toast.success('Evaluación publicada exitosamente');
      const updated = evaluaciones.map(e => 
        e.id === id ? { ...e, estado: 'PUBLICADA' } : e
      );
      setEvaluaciones(updated);
      setStats(prev => ({
        ...prev,
        publicadas: prev.publicadas + 1,
        pendientes: prev.pendientes - 1
      }));
    } catch (error) {
      toast.error('Error al publicar evaluación');
    }
  };

  const columns = [
    { key: 'codigo', label: 'Código' },
    { key: 'nombre', label: 'Nombre' },
    { key: 'curso_nombre', label: 'Curso' },
    { key: 'tipo', label: 'Tipo' },
    { key: 'ponderacion', label: 'Ponderación' },
    {
      key: 'estado',
      label: 'Estado',
      render: (value) => (
        <span className={`badge ${value === 'PUBLICADA' ? 'badge-success' : 'badge-warning'}`}>
          {value || 'PENDIENTE'}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Acciones',
      render: (_, row) => (
        <div className="actions">
          <Button 
            variant="secondary" 
            size="sm"
            onClick={() => handleVerNotas(row.id)}
            aria-label="Ver notas de la evaluación"
          >
            📊 Ver Notas
          </Button>
          {row.estado !== 'PUBLICADA' && (
            <Button 
              variant="success" 
              size="sm"
              onClick={() => handlePublicar(row.id)}
              aria-label="Publicar evaluación"
            >
              📢 Publicar
            </Button>
          )}
        </div>
      )
    }
  ];

  const notasColumns = [
    { 
      key: 'estudiante_nombres', 
      label: 'Estudiante',
      render: (value, row) => `${value} ${row.estudiante_apellidos || ''}`
    },
    { 
      key: 'nota', 
      label: 'Nota', 
      render: (v) => v !== null && v !== undefined ? Number(v).toFixed(2) : 'Sin calificar' 
    },
    { key: 'estado', label: 'Estado' },
    { key: 'comentario', label: 'Comentario', render: (v) => v || '-' },
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando evaluaciones..." />
      </div>
    );
  }

  return (
    <div className="docente-evaluaciones fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">📝 Mis Evaluaciones</h1>
          <p className="page-subtitle">Evaluaciones de los cursos asignados</p>
        </div>
        <div className="page-actions">
          <div className="stats-badge">
            <span>Total: {stats.total}</span>
            <span className="stats-publicadas">📢 {stats.publicadas}</span>
            <span className="stats-pendientes">⏳ {stats.pendientes}</span>
          </div>
        </div>
      </div>

      <div className="filter-bar">
        <span className="filter-label">Filtrar por curso:</span>
        <button
          className={`filter-btn ${!cursoIdParam ? 'active' : ''}`}
          onClick={() => navigate('/docente/evaluaciones')}
          aria-label="Mostrar todas las evaluaciones"
        >
          Todos
        </button>
        {cursos.map((curso) => (
          <button
            key={curso.id}
            className={`filter-btn ${parseInt(cursoIdParam) === curso.id ? 'active' : ''}`}
            onClick={() => navigate(`/docente/evaluaciones?curso=${curso.id}`)}
            aria-label={`Filtrar por curso ${curso.nombre}`}
          >
            {curso.nombre}
          </button>
        ))}
      </div>

      <Table
        columns={columns}
        data={evaluaciones}
        loading={loading}
        emptyMessage="No hay evaluaciones para tus cursos"
        caption="Listado de evaluaciones"
      />

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={`📊 Notas - ${selectedEvaluacion?.nombre || 'Evaluación'}`}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cerrar
            </Button>
            {selectedEvaluacion?.estado !== 'PUBLICADA' && estudiantesCurso.length > 0 && (
              <>
                <Button variant="primary" onClick={handleGuardarNotas} disabled={savingNotas}>
                  {savingNotas ? 'Guardando...' : '💾 Guardar notas'}
                </Button>
                <Button variant="success" onClick={handlePublicarEvaluacion} disabled={savingNotas}>
                  📢 Publicar
                </Button>
              </>
            )}
          </>
        }
      >
        <div className="modal-evaluacion-info">
          <div><strong>Curso:</strong> {selectedEvaluacion?.curso_nombre}</div>
          <div><strong>Tipo:</strong> {selectedEvaluacion?.tipo}</div>
          <div><strong>Ponderación:</strong> {selectedEvaluacion?.ponderacion}</div>
          <div>
            <strong>Estado:</strong> 
            <span className={`badge ${selectedEvaluacion?.estado === 'PUBLICADA' ? 'badge-success' : 'badge-warning'}`}>
              {selectedEvaluacion?.estado || 'PENDIENTE'}
            </span>
          </div>
        </div>

        {selectedEvaluacion?.estado === 'PUBLICADA' ? (
          <Table
            columns={notasColumns}
            data={notas}
            emptyMessage="No hay notas registradas para esta evaluación"
            caption="Listado de notas"
          />
        ) : estudiantesCurso.length === 0 ? (
          <p>No hay estudiantes matriculados en el curso de esta evaluación.</p>
        ) : (
          <table className="notas-form-table">
            <caption className="sr-only">Registro de notas por estudiante</caption>
            <thead>
              <tr>
                <th scope="col">Estudiante</th>
                <th scope="col">Nota (0-{selectedEvaluacion?.puntaje_maximo || 20})</th>
                <th scope="col">Comentario</th>
              </tr>
            </thead>
            <tbody>
              {estudiantesCurso.map((est) => (
                <tr key={est.id}>
                  <td>{est.nombres} {est.apellidos}</td>
                  <td style={{ width: 110 }}>
                    <Input
                      type="number"
                      min="0"
                      max={selectedEvaluacion?.puntaje_maximo || 20}
                      step="0.1"
                      value={notasForm[est.id]?.nota ?? ''}
                      onChange={(e) => handleNotaChange(est.id, 'nota', e.target.value)}
                      aria-label={`Nota de ${est.nombres} ${est.apellidos}`}
                    />
                  </td>
                  <td>
                    <Input
                      type="text"
                      value={notasForm[est.id]?.comentario ?? ''}
                      onChange={(e) => handleNotaChange(est.id, 'comentario', e.target.value)}
                      aria-label={`Comentario para ${est.nombres} ${est.apellidos}`}
                      placeholder="Opcional"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Modal>

    </div>
  );
};

export default DocenteEvaluaciones;