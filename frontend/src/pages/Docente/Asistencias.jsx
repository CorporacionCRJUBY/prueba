/**
 * ============================================
 * DOCENTE ASISTENCIAS - Registro de asistencias
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { asistenciasApi, cursosApi } from '../../api';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';
import { useSearchParams } from 'react-router-dom';

const DocenteAsistencias = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const cursoIdParam = searchParams.get('curso');

  const [asistencias, setAsistencias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedCurso, setSelectedCurso] = useState(null);
  const [cursos, setCursos] = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [selectedFecha, setSelectedFecha] = useState(new Date().toISOString().split('T')[0]);
  const [registrando, setRegistrando] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [asistenciaForm, setAsistenciaForm] = useState({});

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const cursosRes = await cursosApi.getAll({ docente_id: user?.id });
        const cursosData = cursosRes.data || [];
        setCursos(cursosData);

        if (cursoIdParam) {
          const curso = cursosData.find(c => c.id === parseInt(cursoIdParam));
          if (curso) {
            setSelectedCurso(curso);
            await loadEstudiantes(curso.id, selectedFecha);
          }
        }
        
        const asistenciasRes = await asistenciasApi.getAll();
        setAsistencias(asistenciasRes.data || []);
      } catch (error) {
        console.error('Error al cargar datos:', error);
        toast.error('Error al cargar datos');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user, cursoIdParam]);

  const loadEstudiantes = async (cursoId, fecha) => {
    try {
      const response = await cursosApi.getEstudiantes(cursoId);
      setEstudiantes(response.data || []);
      
      const form = {};
      let locked = false;
      
      // Fetch existing assistances for this specific date and course
      const existingRes = await asistenciasApi.getAll({ curso_id: cursoId, fecha: fecha });
      const existingAsistencias = existingRes.data || [];
      
      if (existingAsistencias.length > 0) {
        locked = true;
        // Populate the form with existing data
        (response.data || []).forEach(est => {
          const found = existingAsistencias.find(a => a.estudiante_id === est.id);
          form[est.id] = { 
            tipo: found ? found.tipo : 'P', 
            observaciones: found ? found.observaciones || '' : '' 
          };
        });
      } else {
        // Empty form
        (response.data || []).forEach(est => {
          form[est.id] = { tipo: 'P', observaciones: '' };
        });
      }
      
      setAsistenciaForm(form);
      setIsLocked(locked);
    } catch (error) {
      toast.error('Error al cargar estudiantes');
    }
  };

  const handleCursoSelect = async (curso) => {
    setSelectedCurso(curso);
    await loadEstudiantes(curso.id);
    setShowModal(true);
  };

  
  const handleFechaChange = async (fecha) => {
    setSelectedFecha(fecha);
    if (selectedCurso) {
      await loadEstudiantes(selectedCurso.id, fecha);
    }
  };

  const handleAsistenciaChange = (estudianteId, field, value) => {
    setAsistenciaForm(prev => ({
      ...prev,
      [estudianteId]: {
        ...prev[estudianteId],
        [field]: value
      }
    }));
  };

  const handleRegistrarAsistencia = async () => {
    try {
      setRegistrando(true);
      const asistenciasData = Object.entries(asistenciaForm).map(([estudianteId, data]) => ({
        estudiante_id: parseInt(estudianteId),
        curso_id: selectedCurso.id,
        fecha: selectedFecha,
        tipo: data.tipo,
        observaciones: data.observaciones || null
      }));

      await asistenciasApi.registerMassive({ asistencias: asistenciasData });
      toast.success('Asistencia registrada exitosamente');
      setShowModal(false);
      
      const asistenciasRes = await asistenciasApi.getAll();
      setAsistencias(asistenciasRes.data || []);
    } catch (error) {
      console.error('Error al registrar asistencia:', error);
      toast.error(error.response?.data?.message || 'Error al registrar asistencia');
    } finally {
      setRegistrando(false);
    }
  };

  const columns = [
    { 
      key: 'estudiante_nombre', 
      label: 'Estudiante',
      render: (value, row) => value || (row.estudiante_nombres ? `${row.estudiante_nombres} ${row.estudiante_apellidos || ''}` : '—')
    },
    { key: 'curso_nombre', label: 'Curso' },
    { key: 'fecha', label: 'Fecha' },
    {
      key: 'tipo',
      label: 'Estado',
      render: (value) => {
        const tipos = {
          'P': { label: 'Presente', className: 'badge-success' },
          'T': { label: 'Tardanza', className: 'badge-warning' },
          'FJ': { label: 'Falta Justificada', className: 'badge-info' },
          'FI': { label: 'Falta Injustificada', className: 'badge-danger' }
        };
        const info = tipos[value] || tipos['P'];
        return <span className={`badge ${info.className}`}>{info.label}</span>;
      }
    }
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando asistencias..." />
      </div>
    );
  }

  return (
    <div className="docente-asistencias fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">✅ Control de Asistencia</h1>
          <p className="page-subtitle">Registro de asistencia de estudiantes</p>
        </div>
      </div>

      <div className="cursos-section">
        <h3 className="cursos-title">📚 Tus Cursos</h3>
        {cursos.length === 0 ? (
          <p className="no-cursos">No tienes cursos asignados</p>
        ) : (
          <div className="cursos-grid">
            {cursos.map((curso) => (
              <div key={curso.id} className="curso-card">
                <h4>{curso.nombre}</h4>
                <p>{curso.grado_nombre || 'Sin grado'} • {curso.horas_semanales}h/sem</p>
                <Button 
                  variant="primary" 
                  size="sm"
                  onClick={() => handleCursoSelect(curso)}
                  aria-label={`Registrar asistencia para ${curso.nombre}`}
                >
                  📋 Registrar Asistencia
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Card title="📊 Historial de Asistencias">
        <Table
          columns={columns}
          data={asistencias}
          loading={loading}
          emptyMessage="No hay registros de asistencia"
          caption="Historial de asistencias"
        />
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={`📋 Registrar Asistencia - ${selectedCurso?.nombre}`}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowModal(false)} disabled={registrando}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleRegistrarAsistencia} loading={registrando}>
              Guardar Asistencia
            </Button>
          </>
        }
      >
        <div className="asistencia-modal">
          {isLocked && <div style={{padding: "10px", background: "#fef3c7", color: "#92400e", borderRadius: "8px", marginBottom: "10px"}}>✅ La asistencia de esta fecha ya fue registrada y no puede modificarse.</div>}
          <div className="asistencia-fecha">
            <label htmlFor="fecha-asistencia" className="form-label">Fecha:</label>
            <input
              id="fecha-asistencia"
              type="date"
              value={selectedFecha}
              onChange={(e) => handleFechaChange(e.target.value)}
              className="form-input"
              aria-label="Fecha de asistencia"
            />
            <span className="estudiantes-count">{estudiantes.length} estudiantes</span>
          </div>

          <div className="asistencia-table-wrap">
            <table className="asistencia-table" role="table" aria-label="Registro de asistencia por estudiante">
              <thead>
                <tr>
                  <th scope="col">Estudiante</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Observaciones</th>
                </tr>
              </thead>
              <tbody>
                {estudiantes.map((estudiante) => (
                  <tr key={estudiante.id}>
                    <td>
                      {estudiante.nombres} {estudiante.apellidos}
                      <span className="estudiante-codigo">{estudiante.codigo}</span>
                    </td>
                    <td>
                      <select
                        value={asistenciaForm[estudiante.id]?.tipo || 'P'}
                        onChange={(e) => handleAsistenciaChange(estudiante.id, 'tipo', e.target.value)}
                        disabled={isLocked}
                        className="asistencia-select"
                        aria-label={`Estado de asistencia para ${estudiante.nombres} ${estudiante.apellidos}`}
                      >
                        <option value="P">✅ Presente</option>
                        <option value="T">⏰ Tardanza</option>
                        <option value="FJ">📝 Falta Justificada</option>
                        <option value="FI">❌ Falta Injustificada</option>
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        placeholder="Observaciones"
                        value={asistenciaForm[estudiante.id]?.observaciones || ''}
                        onChange={(e) => handleAsistenciaChange(estudiante.id, 'observaciones', e.target.value)}
                        disabled={isLocked}
                        className="asistencia-observacion"
                        aria-label={`Observaciones para ${estudiante.nombres} ${estudiante.apellidos}`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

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
        .docente-asistencias {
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
        .cursos-section {
          margin-bottom: var(--spacing-6);
        }
        .cursos-title {
          font-size: var(--text-base);
          font-weight: var(--font-weight-semibold);
          color: var(--text-primary);
          margin: 0 0 var(--spacing-4);
        }
        .no-cursos {
          color: var(--text-secondary);
          text-align: center;
          padding: var(--spacing-4) 0;
        }
        .cursos-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
          gap: var(--spacing-4);
        }
        .curso-card {
          padding: var(--spacing-4);
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          border: 1px solid var(--border-color);
          box-shadow: var(--shadow-sm);
          transition: all 0.3s ease;
        }
        .curso-card:hover {
          box-shadow: var(--shadow-md);
          transform: translateY(-2px);
        }
        @media (prefers-reduced-motion: reduce) {
          .curso-card {
            transition: none;
          }
          .curso-card:hover {
            transform: none;
          }
        }
        .curso-card h4 {
          margin: 0;
          font-size: var(--text-base);
          color: var(--text-primary);
        }
        .curso-card p {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          margin: var(--spacing-1) 0 var(--spacing-3);
        }
        .asistencia-modal {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-4);
        }
        .asistencia-fecha {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
          flex-wrap: wrap;
          padding: var(--spacing-3);
          background: var(--gray-50);
          border-radius: var(--radius-md);
        }
        .form-label {
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
          font-size: var(--text-sm);
        }
        .form-input {
          padding: var(--spacing-2) var(--spacing-3);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          font-size: var(--text-sm);
          background: var(--bg-input);
          color: var(--text-primary);
          min-height: 44px;
        }
        .form-input:focus {
          outline: none;
          border-color: var(--primary-500);
          box-shadow: 0 0 0 3px var(--primary-100);
        }
        .estudiantes-count {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          margin-left: auto;
        }
        .asistencia-table-wrap {
          max-height: 400px;
          overflow-y: auto;
          border: 1px solid var(--border-color);
          border-radius: var(--radius-md);
        }
        .asistencia-table {
          width: 100%;
          border-collapse: collapse;
          font-size: var(--text-sm);
        }
        .asistencia-table thead {
          background: var(--gray-50);
          position: sticky;
          top: 0;
          z-index: 1;
        }
        .asistencia-table th {
          padding: var(--spacing-2) var(--spacing-3);
          text-align: left;
          font-weight: var(--font-weight-semibold);
          color: var(--text-secondary);
          border-bottom: 2px solid var(--border-color);
          font-size: var(--text-xs);
          text-transform: uppercase;
          letter-spacing: 0.6px;
        }
        .asistencia-table td {
          padding: var(--spacing-2) var(--spacing-3);
          border-bottom: 1px solid var(--border-color);
          vertical-align: middle;
        }
        .asistencia-table tbody tr:hover {
          background: var(--gray-50);
        }
        .estudiante-codigo {
          font-size: var(--text-xs);
          color: var(--text-secondary);
          margin-left: var(--spacing-2);
        }
        .asistencia-select {
          padding: var(--spacing-1) var(--spacing-2);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          font-size: var(--text-sm);
          background: var(--bg-input);
          color: var(--text-primary);
          min-height: 36px;
          width: 100%;
          max-width: 160px;
        }
        .asistencia-select:focus {
          outline: none;
          border-color: var(--primary-500);
        }
        .asistencia-observacion {
          width: 100%;
          padding: var(--spacing-1) var(--spacing-2);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          font-size: var(--text-sm);
          background: var(--bg-input);
          color: var(--text-primary);
          min-height: 36px;
        }
        .asistencia-observacion:focus {
          outline: none;
          border-color: var(--primary-500);
        }
        @media (max-width: 768px) {
          .docente-asistencias {
            padding: var(--spacing-4);
          }
          .cursos-grid {
            grid-template-columns: 1fr 1fr;
          }
          .asistencia-fecha {
            flex-direction: column;
            align-items: stretch;
          }
          .estudiantes-count {
            margin-left: 0;
          }
          .asistencia-table-wrap {
            max-height: 300px;
          }
          .asistencia-select {
            max-width: 100%;
          }
        }
        @media (max-width: 480px) {
          .cursos-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (prefers-contrast: high) {
          .form-input {
            border: 2px solid var(--text-primary);
          }
          .form-input:focus {
            outline: 3px solid var(--text-primary);
            outline-offset: 2px;
          }
          .asistencia-select {
            border: 2px solid var(--text-secondary);
          }
          .asistencia-observacion {
            border: 2px solid var(--text-secondary);
          }
          .curso-card {
            border: 2px solid var(--text-secondary);
          }
        }
      `}</style>
    </div>
  );
};

export default DocenteAsistencias;