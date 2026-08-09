/**
 * ============================================
 * ESTUDIANTE DETAIL - Detalle de estudiante
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { estudiantesApi } from '../../../api';
import Card from '../../common/Card';
import Button from '../../common/Button';
import Spinner from '../../common/Spinner';
import PhotoUpload from '../../common/PhotoUpload';
import toast from 'react-hot-toast';

const EstudianteDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [estudiante, setEstudiante] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadEstudiante = async () => {
      try {
        const response = await estudiantesApi.getById(id);
        setEstudiante(response.data);
      } catch (error) {
        toast.error('Error al cargar el estudiante');
        navigate('/admin/estudiantes');
      } finally {
        setLoading(false);
      }
    };
    loadEstudiante();
  }, [id, navigate]);

  if (loading) {
    return <Spinner label="Cargando datos del estudiante..." />;
  }

  if (!estudiante) {
    return <div role="alert">Estudiante no encontrado</div>;
  }

  const handleFotoUpload = async (base64) => {
    const response = await estudiantesApi.uploadFoto(estudiante.id, base64);
    setEstudiante(prev => ({ ...prev, foto_url: response.data?.foto_url || base64 }));
  };

  const iniciales = `${estudiante.nombres?.[0] || ''}${estudiante.apellidos?.[0] || ''}`.toUpperCase();

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
          <PhotoUpload
            fotoUrl={estudiante.foto_url}
            iniciales={iniciales || '👤'}
            onUpload={handleFotoUpload}
            size={72}
            ariaLabel={`Foto de perfil de ${estudiante.nombres} ${estudiante.apellidos}`}
          />
          <div>
            <h1 className="page-title">
              {estudiante.nombres} {estudiante.apellidos}
              <small>Código: {estudiante.codigo}</small>
            </h1>
          </div>
        </div>
        <div className="page-actions">
          <Button variant="secondary" onClick={() => navigate('/admin/estudiantes')}>
            ← Volver
          </Button>
          <Button variant="primary" onClick={() => navigate(`/admin/estudiantes/${id}/editar`)}>
            ✏️ Editar
          </Button>
          <Button variant="secondary" onClick={() => navigate(`/admin/estudiantes/${id}/expediente`)}>
            🩺 Expediente
          </Button>
        </div>
      </div>

      <div className="estudiante-grid">
        <Card title="Información Personal">
          <div className="info-grid">
            <div><strong>Nombres:</strong> {estudiante.nombres}</div>
            <div><strong>Apellidos:</strong> {estudiante.apellidos}</div>
            <div><strong>Fecha de Nacimiento:</strong> {estudiante.fecha_nacimiento}</div>
            <div><strong>Género:</strong> {estudiante.genero || 'No especificado'}</div>
          </div>
        </Card>

        <Card title="Información de Contacto">
          <div className="info-grid">
            <div><strong>Teléfono:</strong> {estudiante.telefono || 'No registrado'}</div>
            <div><strong>Email:</strong> {estudiante.email || 'No registrado'}</div>
            <div><strong>Dirección:</strong> {estudiante.direccion || 'No registrada'}</div>
          </div>
        </Card>

        <Card title="Información Académica">
          <div className="info-grid">
            <div><strong>Grado:</strong> {estudiante.grado_nombre || 'Sin asignar'}</div>
            <div><strong>Sección:</strong> {estudiante.seccion_nombre || 'Sin asignar'}</div>
            <div>
              <strong>Estado:</strong>{' '}
              <span className={`badge ${estudiante.estado === 'ACTIVO' ? 'badge-success' : 'badge-danger'}`}>
                {estudiante.estado || 'ACTIVO'}
              </span>
            </div>
          </div>
        </Card>

        <Card title="Documentación">
          <div className="info-grid">
            <div><strong>Tipo de Documento:</strong> {estudiante.tipo_documento || 'DNI'}</div>
            <div><strong>Número de Documento:</strong> {estudiante.numero_documento}</div>
          </div>
        </Card>
      </div>

      <style>{`
        .estudiante-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--spacing-5);
        }
        .info-grid {
          display: grid;
          gap: var(--spacing-2);
        }
        @media (max-width: 768px) {
          .estudiante-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default EstudianteDetail;