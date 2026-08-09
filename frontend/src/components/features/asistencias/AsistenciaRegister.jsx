/**
 * ============================================
 * ASISTENCIA REGISTER - Registro de asistencia
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { asistenciasApi, estudiantesApi, cursosApi } from '../../../api';
import Input from '../../common/Input';
import Select from '../../common/Select';
import Button from '../../common/Button';
import toast from 'react-hot-toast';

const AsistenciaRegister = ({ onSuccess, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [estudiantes, setEstudiantes] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [formData, setFormData] = useState({
    estudiante_id: '',
    curso_id: '',
    fecha: new Date().toISOString().split('T')[0],
    tipo: 'P',
    justificacion: '',
    observaciones: ''
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    const loadData = async () => {
      try {
        const [estudiantesRes, cursosRes] = await Promise.all([
          estudiantesApi.getAll(),
          cursosApi.getAll()
        ]);
        setEstudiantes(estudiantesRes.data || []);
        setCursos(cursosRes.data || []);
      } catch (error) {
        toast.error('Error al cargar datos');
      }
    };
    loadData();
  }, []);

  const estudianteOptions = estudiantes.map(e => ({
    value: e.id,
    label: `${e.codigo} - ${e.nombres} ${e.apellidos}`
  }));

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
    if (!formData.estudiante_id) {newErrors.estudiante_id = 'El estudiante es requerido';}
    if (!formData.curso_id) {newErrors.curso_id = 'El curso es requerido';}
    if (!formData.fecha) {newErrors.fecha = 'La fecha es requerida';}
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {return;}

    setLoading(true);
    try {
      await asistenciasApi.create(formData);
      toast.success('Asistencia registrada exitosamente');
      onSuccess();
    } catch (error) {
      const message = error.response?.data?.message || 'Error al registrar asistencia';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="asistencia-form">
      <div className="form-row">
        <Select
          label="Estudiante"
          name="estudiante_id"
          value={formData.estudiante_id}
          onChange={handleChange}
          options={estudianteOptions}
          placeholder="Seleccionar estudiante"
          error={errors.estudiante_id}
          required
          aria-label="Seleccionar estudiante"
        />
        <Select
          label="Curso"
          name="curso_id"
          value={formData.curso_id}
          onChange={handleChange}
          options={cursoOptions}
          placeholder="Seleccionar curso"
          error={errors.curso_id}
          required
          aria-label="Seleccionar curso"
        />
      </div>
      <div className="form-row">
        <Input
          label="Fecha"
          name="fecha"
          type="date"
          value={formData.fecha}
          onChange={handleChange}
          error={errors.fecha}
          required
          aria-label="Fecha de asistencia"
        />
        <Select
          label="Estado"
          name="tipo"
          value={formData.tipo}
          onChange={handleChange}
          options={[
            { value: 'P', label: 'Presente' },
            { value: 'T', label: 'Tardanza' },
            { value: 'FJ', label: 'Falta Justificada' },
            { value: 'FI', label: 'Falta Injustificada' }
          ]}
          aria-label="Estado de asistencia"
        />
      </div>
      <Input
        label="Justificación"
        name="justificacion"
        value={formData.justificacion}
        onChange={handleChange}
        as="textarea"
        placeholder="Motivo de la falta (si aplica)"
        aria-label="Justificación de la falta"
      />
      <Input
        label="Observaciones"
        name="observaciones"
        value={formData.observaciones}
        onChange={handleChange}
        as="textarea"
        placeholder="Observaciones adicionales"
        aria-label="Observaciones adicionales"
      />

      <div className="form-actions">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" loading={loading}>
          Registrar
        </Button>
      </div>

      <style>{`
        .asistencia-form {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-4);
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

export default AsistenciaRegister;