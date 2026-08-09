/**
 * ============================================
 * DOCENTE DETAIL - Detalle de docente
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { docentesApi } from '../../../api';
import Card from '../../common/Card';
import Button from '../../common/Button';
import Spinner from '../../common/Spinner';
import PhotoUpload from '../../common/PhotoUpload';
import toast from 'react-hot-toast';

const DocenteDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [docente, setDocente] = useState(null);
  const [cursos, setCursos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDocente = async () => {
      try {
        setLoading(true);
        const [docenteRes, cursosRes] = await Promise.all([
          docentesApi.getById(id),
          docentesApi.getCursos(id)
        ]);
        setDocente(docenteRes.data);
        setCursos(cursosRes.data || []);
      } catch (error) {
        toast.error('Error al cargar el docente');
        navigate('/admin/docentes');
      } finally {
        setLoading(false);
      }
    };
    loadDocente();
  }, [id, navigate]);

  if (loading) {
    return <Spinner label="Cargando datos del docente..." />;
  }

  if (!docente) {
    return <div role="alert">Docente no encontrado</div>;
  }

  const handleFotoUpload = async (base64) => {
    const response = await docentesApi.uploadFoto(docente.id, base64);
    setDocente(prev => ({ ...prev, foto_url: response.data?.foto_url || base64 }));
  };

  const iniciales = `${docente.nombres?.[0] || ''}${docente.apellidos?.[0] || ''}`.toUpperCase();

  return (
    <div className="fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
          <PhotoUpload
            fotoUrl={docente.foto_url}
            iniciales={iniciales || '👤'}
            onUpload={handleFotoUpload}
            size={72}
            ariaLabel={`Foto de perfil de ${docente.nombres} ${docente.apellidos}`}
          />
          <div>
            <h1 className="page-title">
              {docente.nombres} {docente.apellidos}
              <small>Código: {docente.codigo}</small>
            </h1>
          </div>
        </div>
        <div className="page-actions">
          <Button variant="secondary" onClick={() => navigate('/admin/docentes')}>
            ← Volver
          </Button>
        </div>
      </div>

      <div className="docente-grid">
        <Card title="Información Personal">
          <div className="info-grid">
            <div><strong>Nombres:</strong> {docente.nombres}</div>
            <div><strong>Apellidos:</strong> {docente.apellidos}</div>
            <div><strong>Fecha de Nacimiento:</strong> {docente.fecha_nacimiento || 'No registrada'}</div>
            <div><strong>Especialidad:</strong> {docente.especialidad || 'No especificada'}</div>
            <div>
              <strong>Estado:</strong>{' '}
              <span className={`badge ${docente.estado === 'ACTIVO' ? 'badge-success' : 'badge-danger'}`}>
                {docente.estado || 'ACTIVO'}
              </span>
            </div>
          </div>
        </Card>

        <Card title="Información de Contacto">
          <div className="info-grid">
            <div><strong>Teléfono:</strong> {docente.telefono || 'No registrado'}</div>
            <div><strong>Email:</strong> {docente.email || 'No registrado'}</div>
            <div><strong>Dirección:</strong> {docente.direccion || 'No registrada'}</div>
          </div>
        </Card>

        <Card title="Documentación">
          <div className="info-grid">
            <div><strong>Tipo de Documento:</strong> {docente.tipo_documento || 'DNI'}</div>
            <div><strong>Número de Documento:</strong> {docente.numero_documento}</div>
          </div>
        </Card>

        <Card title="Resumen">
          <div className="info-grid">
            <div><strong>Cursos asignados:</strong> {cursos.length}</div>
          </div>
        </Card>
      </div>

      <Card title="Cursos Asignados" subtitle="Expediente académico del docente">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Curso</th>
                <th>Grado</th>
                <th>Horas semanales</th>
              </tr>
            </thead>
            <tbody>
              {cursos.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '20px' }}>
                    Sin cursos asignados
                  </td>
                </tr>
              ) : (
                cursos.map(curso => (
                  <tr key={curso.id}>
                    <td>{curso.codigo}</td>
                    <td>{curso.nombre}</td>
                    <td>{curso.grado_nombre || 'Sin asignar'}</td>
                    <td>{curso.horas_semanales}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <style>{`
        .docente-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--spacing-5);
          margin-bottom: var(--spacing-5);
        }
        .info-grid {
          display: grid;
          gap: var(--spacing-2);
        }
        @media (max-width: 768px) {
          .docente-grid {
            grid-template-columns: 1fr;
          }
        }
        .fade-in {
          animation: fadeIn 0.3s ease;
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
      `}</style>
    </div>
  );
};

export default DocenteDetail;