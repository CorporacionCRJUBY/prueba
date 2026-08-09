/**
 * ============================================
 * EVALUACION FORM - Formulario de evaluaciones
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { evaluacionesApi, cursosApi } from '../../../api';
import Input from '../../common/Input';
import Select from '../../common/Select';
import Button from '../../common/Button';
import toast from 'react-hot-toast';

const EvaluacionForm = ({ initialData, onSuccess, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [cursos, setCursos] = useState([]);
  const [formData, setFormData] = useState({
    codigo: initialData?.codigo || '',
    nombre: initialData?.nombre || '',
    descripcion: initialData?.descripcion || '',
    curso_id: initialData?.curso_id || '',
    tipo: initialData?.tipo || 'PRACTICA',
    ponderacion: initialData?.ponderacion || 1.0,
    puntaje_maximo: initialData?.puntaje_maximo || 20.00,
    fecha_publicacion: initialData?.fecha_publicacion || '',
    fecha_cierre: initialData?.fecha_cierre || '',
    estado: initialData?.estado || 'PENDIENTE'
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    const loadCursos = async () => {
      try {
        const response = await cursosApi.getAll();
        setCursos(response.data || []);
      } catch (error) {
        toast.error('Error al cargar cursos');
      }
    };
    loadCursos();
  }, []);

  const cursoOptions = cursos.map(c => ({
    value: c.id,
    label: `${c.nombre} - ${c.grado_nombre || ''}`
  }));

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.codigo) {newErrors.codigo = 'El código es requerido';}
    if (!formData.nombre) {newErrors.nombre = 'El nombre es requerido';}
    if (!formData.curso_id) {newErrors.curso_id = 'El curso es requerido';}
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {return;}

    setLoading(true);
    try {
      if (initialData?.id) {
        await evaluacionesApi.update(initialData.id, formData);
        toast.success('Evaluación actualizada exitosamente');
      } else {
        await evaluacionesApi.create(formData);
        toast.success('Evaluación creada exitosamente');
      }
      onSuccess();
    } catch (error) {
      const message = error.response?.data?.message || 'Error al guardar evaluación';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="evaluacion-form">
      <div className="form-section">
        <div className="form-section-title">📝 Información General</div>
        <div className="form-row">
          <Input
            label="Código"
            name="codigo"
            value={formData.codigo}
            onChange={handleChange}
            error={errors.codigo}
            required
            disabled={!!initialData?.id}
            aria-label="Código de la evaluación"
          />
          <Input
            label="Nombre"
            name="nombre"
            value={formData.nombre}
            onChange={handleChange}
            error={errors.nombre}
            required
            aria-label="Nombre de la evaluación"
          />
        </div>
        <Select
          label="Curso"
          name="curso_id"
          value={formData.curso_id}
          onChange={handleChange}
          options={cursoOptions}
          placeholder="Seleccionar curso"
          error={errors.curso_id}
          required
          aria-label="Curso de la evaluación"
        />
        <Input
          label="Descripción"
          name="descripcion"
          value={formData.descripcion}
          onChange={handleChange}
          as="textarea"
          aria-label="Descripción de la evaluación"
        />
      </div>

      <div className="form-section">
        <div className="form-section-title">⚙️ Configuración</div>
        <div className="form-row">
          <Select
            label="Tipo"
            name="tipo"
            value={formData.tipo}
            onChange={handleChange}
            options={[
              { value: 'PRACTICA', label: 'Práctica' },
              { value: 'DIAGNOSTICA', label: 'Diagnóstica' },
              { value: 'FORMATIVA', label: 'Formativa' },
              { value: 'SUMARIA', label: 'Sumaria' }
            ]}
            aria-label="Tipo de evaluación"
          />
          <Input
            label="Ponderación"
            name="ponderacion"
            type="number"
            step="0.5"
            min="0.5"
            max="5"
            value={formData.ponderacion}
            onChange={handleChange}
            aria-label="Ponderación de la evaluación"
          />
        </div>
        <div className="form-row">
          <Input
            label="Puntaje Máximo"
            name="puntaje_maximo"
            type="number"
            step="0.5"
            min="1"
            value={formData.puntaje_maximo}
            onChange={handleChange}
            aria-label="Puntaje máximo de la evaluación"
          />
          <Select
            label="Estado"
            name="estado"
            value={formData.estado}
            onChange={handleChange}
            options={[
              { value: 'PENDIENTE', label: 'Pendiente' },
              { value: 'PUBLICADA', label: 'Publicada' },
              { value: 'CERRADA', label: 'Cerrada' }
            ]}
            aria-label="Estado de la evaluación"
          />
        </div>
      </div>

      <div className="form-section">
        <div className="form-section-title">📅 Fechas</div>
        <div className="form-row">
          <Input
            label="Fecha de Publicación"
            name="fecha_publicacion"
            type="date"
            value={formData.fecha_publicacion}
            onChange={handleChange}
            aria-label="Fecha de publicación de la evaluación"
          />
          <Input
            label="Fecha de Cierre"
            name="fecha_cierre"
            type="date"
            value={formData.fecha_cierre}
            onChange={handleChange}
            aria-label="Fecha de cierre de la evaluación"
          />
        </div>
      </div>

      <div className="form-actions">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" loading={loading}>
          {initialData?.id ? 'Actualizar' : 'Crear'}
        </Button>
      </div>

      <style>{`
        .evaluacion-form {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-4);
        }
        .form-section {
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          padding: var(--spacing-4);
          border: 1px solid var(--border-color);
        }
        .form-section-title {
          font-size: var(--text-sm);
          font-weight: var(--font-weight-semibold);
          color: var(--text-primary);
          margin-bottom: var(--spacing-3);
          padding-bottom: var(--spacing-2);
          border-bottom: 1px solid var(--border-color);
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--spacing-4);
        }
        .form-actions {
          display: flex;
          justify-content: flex-end;
          gap: var(--spacing-3);
          margin-top: var(--spacing-4);
          padding-top: var(--spacing-4);
          border-top: 1px solid var(--border-color);
        }
        @media (max-width: 768px) {
          .form-row {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </form>
  );
};

export default EvaluacionForm;