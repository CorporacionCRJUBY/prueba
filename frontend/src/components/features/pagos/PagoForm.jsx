/**
 * ============================================
 * PAGO FORM - Formulario de pagos
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { pagosApi, estudiantesApi, pensionesApi } from '../../../api';
import Input from '../../common/Input';
import Select from '../../common/Select';
import Button from '../../common/Button';
import toast from 'react-hot-toast';

const PagoForm = ({ onSuccess, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [estudiantes, setEstudiantes] = useState([]);
  const [cuotas, setCuotas] = useState([]);
  const [formData, setFormData] = useState({
    estudiante_id: '',
    cuota_id: '',
    fecha_pago: new Date().toISOString().split('T')[0],
    monto: '',
    tipo_pago: 'PENSION',
    medio_pago: 'EFECTIVO',
    referencia: ''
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

  const handleEstudianteChange = async (e) => {
    const estudianteId = e.target.value;
    setFormData(prev => ({ ...prev, estudiante_id: estudianteId, cuota_id: '' }));
    
    if (estudianteId) {
      try {
        const response = await pensionesApi.getAll({ estudiante_id: estudianteId });
        const pension = response.data?.[0];
        if (pension) {
          const cuotasRes = await pensionesApi.getCuotas(pension.id);
          setCuotas(cuotasRes.data || []);
        } else {
          setCuotas([]);
        }
      } catch (error) {
        toast.error('Error al cargar cuotas');
      }
    } else {
      setCuotas([]);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const estudianteOptions = estudiantes.map(e => ({
    value: e.id,
    label: `${e.codigo} - ${e.nombres} ${e.apellidos}`
  }));

  const cuotaOptions = cuotas
    .filter(c => c.estado === 'PENDIENTE' || c.estado === 'PARCIAL')
    .map(c => ({
      value: c.id,
      label: `Cuota ${c.numero_cuota} - S/. ${Number(c.saldo_pendiente ?? c.monto).toFixed(2)}`
    }));

  const validate = () => {
    const newErrors = {};
    if (!formData.estudiante_id) {newErrors.estudiante_id = 'El estudiante es requerido';}
    if (!formData.cuota_id) {newErrors.cuota_id = 'La cuota es requerida';}
    if (!formData.monto || formData.monto <= 0) {newErrors.monto = 'El monto es requerido';}
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {return;}

    setLoading(true);
    try {
      await pagosApi.create(formData);
      toast.success('Pago registrado exitosamente');
      onSuccess();
    } catch (error) {
      const message = error.response?.data?.message || 'Error al registrar pago';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="pago-form">
      <div className="form-section">
        <div className="form-section-title">💰 Datos del Pago</div>
        <Select
          label="Estudiante"
          name="estudiante_id"
          value={formData.estudiante_id}
          onChange={handleEstudianteChange}
          options={estudianteOptions}
          placeholder="Seleccionar estudiante"
          error={errors.estudiante_id}
          required
          aria-label="Seleccionar estudiante"
        />
        <Select
          label="Cuota"
          name="cuota_id"
          value={formData.cuota_id}
          onChange={handleChange}
          options={cuotaOptions}
          placeholder="Seleccionar cuota"
          error={errors.cuota_id}
          required
          disabled={!formData.estudiante_id}
          aria-label="Seleccionar cuota"
        />
        <div className="form-row">
          <Input
            label="Fecha de Pago"
            name="fecha_pago"
            type="date"
            value={formData.fecha_pago}
            onChange={handleChange}
            required
            aria-label="Fecha de pago"
          />
          <Input
            label="Monto"
            name="monto"
            type="number"
            step="0.01"
            min="0.01"
            value={formData.monto}
            onChange={handleChange}
            error={errors.monto}
            required
            aria-label="Monto del pago"
          />
        </div>
      </div>

      <div className="form-section">
        <div className="form-section-title">📋 Información Adicional</div>
        <div className="form-row">
          <Select
            label="Tipo de Pago"
            name="tipo_pago"
            value={formData.tipo_pago}
            onChange={handleChange}
            options={[
              { value: 'PENSION', label: 'Pensión' },
              { value: 'MATRICULA', label: 'Matrícula' },
              { value: 'ACTIVIDAD', label: 'Actividad' },
              { value: 'OTRO', label: 'Otro' }
            ]}
            aria-label="Tipo de pago"
          />
          <Select
            label="Medio de Pago"
            name="medio_pago"
            value={formData.medio_pago}
            onChange={handleChange}
            options={[
              { value: 'EFECTIVO', label: 'Efectivo' },
              { value: 'TRANSFERENCIA', label: 'Transferencia' },
              { value: 'TARJETA', label: 'Tarjeta' },
              { value: 'OTRO', label: 'Otro' }
            ]}
            aria-label="Medio de pago"
          />
        </div>
        <Input
          label="Referencia"
          name="referencia"
          value={formData.referencia}
          onChange={handleChange}
          placeholder="Número de operación o referencia"
          aria-label="Referencia del pago"
        />
      </div>

      <div className="form-actions">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" loading={loading}>
          Registrar Pago
        </Button>
      </div>

      <style>{`
        .pago-form {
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

export default PagoForm;