/**
 * ============================================
 * ESTUDIANTE FORM PAGE - Página de formulario
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { estudiantesApi } from '../../../api';
import EstudianteForm from './EstudianteForm';
import Card from '../../common/Card';
import Spinner from '../../common/Spinner';
import toast from 'react-hot-toast';

const EstudianteFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [loading, setLoading] = useState(isEdit);
  const [estudiante, setEstudiante] = useState(null);

  useEffect(() => {
    if (!isEdit) {return;}
    (async () => {
      try {
        setLoading(true);
        const response = await estudiantesApi.getById(id);
        setEstudiante(response.data);
      } catch (error) {
        console.error('Error al cargar estudiante:', error);
        toast.error('No se pudo cargar el estudiante');
        navigate('/admin/estudiantes');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit, navigate]);

  const volver = () => navigate('/admin/estudiantes');

  if (loading) {return <Spinner label="Cargando datos del estudiante..." />;}

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isEdit ? 'Editar Estudiante' : 'Nuevo Estudiante'}
            <small>{isEdit ? 'Actualiza los datos del estudiante' : 'Registra un nuevo estudiante'}</small>
          </h1>
        </div>
      </div>
      <Card>
        <EstudianteForm
          initialData={estudiante}
          onSuccess={volver}
          onCancel={volver}
        />
      </Card>
      <style>{`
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

export default EstudianteFormPage;