/**
 * ============================================
 * PENSION FORM - Formulario de pensiones
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { pensionesApi, estudiantesApi } from '../../../api';
import Input from '../../common/Input';
import Select from '../../common/Select';
import Button from '../../common/Button';
import toast from 'react-hot-toast';

const PensionForm = ({ initialData, onSuccess, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [estudiantes, setEstudiantes] = useState([]);
  const [formData, setFormData] = useState({
    estudiante_id: initialData?.estudiante_id || '',
    mes: initialData?.mes_formateado || new Date().toISOString().split('T')[0],
    monto: initialData?.monto || 500,
    fecha_vencimiento: initialData?.fecha_vencimiento_formateada || '',
    estado: initialData?.estado || 'PENDIENTE',
    observaciones: initialData?.observaciones || '',
    numero_cuotas: 10
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    const loadEstudiantes = async () => {
      try {
        const response = await estudiantesApi.getAll();
        setEstudiantes(response.data || []);
      } catch (error) {
        toast.error('Error al cargar estudiantes');
      }
    };
    loadEstudiantes();
  }, []);

  const estudianteOptions = estudiantes.map(e => ({
    value: e.id,
    label: `${e.codigo} - ${e.nombres} ${e.apellidos}`
  }));

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.estudiante_id) {newErrors.estudiante_id = 'El estudiante es requerido';}
    if (!formData.mes) {newErrors.mes = 'El mes es requerido';}
    if (!formData.monto || formData.monto <= 0) {newErrors.monto = 'El monto debe ser mayor a 0';}
    if (!formData.numero_cuotas || formData.numero_cuotas < 1 || formData.numero_cuotas > 12) {
      newErrors.numero_cuotas = 'Número de cuotas debe ser entre 1 y 12';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const formatMesToDate = (mes) => {
    if (!mes) {return null;}
    if (/^\d{4}-\d{2}-\d{2}$/.test(mes)) {return mes;}
    if (/^\d{4}-\d{2}$/.test(mes)) {return `${mes}-01`;}
    if (mes.includes('T')) {return mes.split('T')[0];}
    const date = new Date(mes);
    if (!isNaN(date.getTime())) {return date.toISOString().split('T')[0];}
    return mes;
  };

  const cleanFormData = (data) => {
    const cleaned = { ...data };
    cleaned.mes = formatMesToDate(cleaned.mes);
    if (!cleaned.fecha_vencimiento || cleaned.fecha_vencimiento === '') {
      delete cleaned.fecha_vencimiento;
    }
    if (!cleaned.observaciones || cleaned.observaciones === '') {
      delete cleaned.observaciones;
    }
    return cleaned;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {return;}

    setLoading(true);
    try {
      const dataToSend = cleanFormData(formData);

      if (initialData?.id) {
        await pensionesApi.update(initialData.id, dataToSend);
        toast.success('Pensión actualizada exitosamente');
      } else {
        await pensionesApi.create(dataToSend);
        toast.success('Pensión creada exitosamente');
      }
      onSuccess();
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Error al guardar pensión';
      toast.error(message);
      console.error('Error al guardar pensión:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="pension-form">
      <div className="form-section">
        <div className="form-section-title">🎓 Datos del Estudiante</div>
        <Select
          label="Estudiante *"
          name="estudiante_id"
          value={formData.estudiante_id}
          onChange={handleChange}
          options={estudianteOptions}
          placeholder="Seleccionar estudiante"
          error={errors.estudiante_id}
          required
          disabled={!!initialData?.id}
          aria-label="Seleccionar estudiante"
        />
      </div>

      <div className="form-section">
        <div className="form-section-title">📅 Configuración de la Pensión</div>
        <div className="form-row">
          <Input
            label="Mes de Pensión *"
            name="mes"
            type="month"
            value={formData.mes ? formData.mes.substring(0, 7) : ''}
            onChange={(e) => {
              setFormData(prev => ({
                ...prev,
                mes: `${e.target.value}-01`
              }));
            }}
            error={errors.mes}
            required
            aria-label="Mes de la pensión"
          />
          <Input
            label="Número de Cuotas *"
            name="numero_cuotas"
            type="number"
            min="1"
            max="12"
            value={formData.numero_cuotas}
            onChange={handleChange}
            error={errors.numero_cuotas}
            required
            disabled={!!initialData?.id}
            aria-label="Número de cuotas"
          />
        </div>
        <div className="form-row">
          <Input
            label="Monto Total *"
            name="monto"
            type="number"
            step="0.01"
            min="0.01"
            value={formData.monto}
            onChange={handleChange}
            error={errors.monto}
            required
            aria-label="Monto total de la pensión"
          />
          <Input
            label="Fecha de Vencimiento"
            name="fecha_vencimiento"
            type="date"
            value={formData.fecha_vencimiento}
            onChange={handleChange}
            aria-label="Fecha de vencimiento"
          />
        </div>
      </div>

      <div className="form-section">
        <div className="form-section-title">📋 Información Adicional</div>
        <div className="form-row">
          <Select
            label="Estado"
            name="estado"
            value={formData.estado}
            onChange={handleChange}
            options={[
              { value: 'PENDIENTE', label: 'Pendiente' },
              { value: 'PAGADA', label: 'Pagada' },
              { value: 'VENCIDA', label: 'Vencida' }
            ]}
            aria-label="Estado de la pensión"
          />
        </div>
        <Input
          label="Observaciones"
          name="observaciones"
          type="textarea"
          value={formData.observaciones}
          onChange={handleChange}
          aria-label="Observaciones"
        />
      </div>

      <div className="form-actions">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" loading={loading}>
          {initialData?.id ? 'Actualizar' : 'Crear Pensión'}
        </Button>
      </div>

      <style>{`
        .pension-form {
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

export default PensionForm;