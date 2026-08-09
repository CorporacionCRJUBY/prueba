/**
 * ============================================
 * CURSO FORM - Formulario de cursos
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { cursosApi, docentesApi } from '../../../api';
import Input from '../../common/Input';
import Select from '../../common/Select';
import Button from '../../common/Button';
import toast from 'react-hot-toast';

const CursoForm = ({ initialData, onSuccess, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [docentes, setDocentes] = useState([]);
  const [formData, setFormData] = useState({
    codigo: initialData?.codigo || '',
    nombre: initialData?.nombre || '',
    descripcion: initialData?.descripcion || '',
    horas_semanales: initialData?.horas_semanales || 4,
    grado_id: initialData?.grado_id || '',
    docente_id: initialData?.docente_id || ''
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    const loadDocentes = async () => {
      try {
        const response = await docentesApi.getAll();
        setDocentes(response.data || []);
      } catch (error) {
        toast.error('Error al cargar docentes');
      }
    };
    loadDocentes();
  }, []);

  const gradoOptions = [
    { value: '1', label: '1° Primaria' },
    { value: '2', label: '2° Primaria' },
    { value: '3', label: '3° Primaria' },
    { value: '4', label: '4° Primaria' },
    { value: '5', label: '5° Primaria' },
    { value: '6', label: '6° Primaria' },
  ];

  const docenteOptions = docentes.map(d => ({
    value: d.id,
    label: `${d.nombres} ${d.apellidos}`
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
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {return;}

    setLoading(true);
    try {
      if (initialData?.id) {
        await cursosApi.update(initialData.id, formData);
        toast.success('Curso actualizado exitosamente');
      } else {
        await cursosApi.create(formData);
        toast.success('Curso creado exitosamente');
      }
      onSuccess();
    } catch (error) {
      const message = error.response?.data?.message || 'Error al guardar curso';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="curso-form">
      <div className="form-row">
        <Input
          label="Código"
          name="codigo"
          value={formData.codigo}
          onChange={handleChange}
          error={errors.codigo}
          required
          disabled={!!initialData?.id}
          aria-label="Código del curso"
        />
        <Input
          label="Nombre"
          name="nombre"
          value={formData.nombre}
          onChange={handleChange}
          error={errors.nombre}
          required
          aria-label="Nombre del curso"
        />
      </div>
      <Input
        label="Descripción"
        name="descripcion"
        value={formData.descripcion}
        onChange={handleChange}
        as="textarea"
        aria-label="Descripción del curso"
      />
      <div className="form-row">
        <Input
          label="Horas Semanales"
          name="horas_semanales"
          type="number"
          min="1"
          max="10"
          value={formData.horas_semanales}
          onChange={handleChange}
          aria-label="Horas semanales"
        />
        <Select
          label="Grado"
          name="grado_id"
          value={formData.grado_id}
          onChange={handleChange}
          options={gradoOptions}
          placeholder="Seleccionar grado"
          aria-label="Grado"
        />
      </div>
      <Select
        label="Docente"
        name="docente_id"
        value={formData.docente_id}
        onChange={handleChange}
        options={docenteOptions}
        placeholder="Seleccionar docente"
        aria-label="Docente asignado"
      />

      <div className="form-actions">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" loading={loading}>
          {initialData?.id ? 'Actualizar' : 'Crear'}
        </Button>
      </div>

      <style>{`
        .curso-form {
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

export default CursoForm;