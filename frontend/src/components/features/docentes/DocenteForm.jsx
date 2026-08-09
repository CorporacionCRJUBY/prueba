/**
 * ============================================
 * DOCENTE FORM - Formulario de docentes
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { docentesApi } from '../../../api';
import Input from '../../common/Input';
import Select from '../../common/Select';
import Button from '../../common/Button';
import PhotoUpload from '../../common/PhotoUpload';
import toast from 'react-hot-toast';

const DocenteForm = ({ initialData, onSuccess, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [cargandoCodigo, setCargandoCodigo] = useState(!initialData?.id);
  const [fotoUrl, setFotoUrl] = useState(initialData?.foto_url || null);
  const [formData, setFormData] = useState({
    codigo: initialData?.codigo || '',
    nombres: initialData?.nombres || '',
    apellidos: initialData?.apellidos || '',
    fecha_nacimiento: initialData?.fecha_nacimiento || '',
    tipo_documento: initialData?.tipo_documento || 'DNI',
    numero_documento: initialData?.numero_documento || '',
    direccion: initialData?.direccion || '',
    telefono: initialData?.telefono || '',
    email: initialData?.email || '',
    especialidad: initialData?.especialidad || '',
    estado: initialData?.estado || 'ACTIVO'
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData?.id) {return;}
    (async () => {
      try {
        setCargandoCodigo(true);
        const response = await docentesApi.getSiguienteCodigo();
        setFormData(prev => ({ ...prev, codigo: response.data?.codigo || '' }));
      } catch (error) {
        toast.error('No se pudo generar el código consecutivo');
      } finally {
        setCargandoCodigo(false);
      }
    })();
  }, [initialData?.id]);

  const handleFotoUpload = async (base64) => {
    if (!initialData?.id) {
      toast.error('Primero guarda al docente para poder subir su foto');
      return;
    }
    const response = await docentesApi.uploadFoto(initialData.id, base64);
    setFotoUrl(response.data?.foto_url || base64);
  };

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
    if (!formData.nombres) {newErrors.nombres = 'Los nombres son requeridos';}
    if (!formData.apellidos) {newErrors.apellidos = 'Los apellidos son requeridos';}
    if (!formData.numero_documento) {newErrors.numero_documento = 'El número de documento es requerido';}
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {return;}

    setLoading(true);
    try {
      if (initialData?.id) {
        await docentesApi.update(initialData.id, formData);
        toast.success('Docente actualizado exitosamente');
      } else {
        await docentesApi.create(formData);
        toast.success('Docente creado exitosamente');
      }
      onSuccess();
    } catch (error) {
      const message = error.response?.data?.message || 'Error al guardar docente';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="docente-form">
      <div className="form-section">
        <div className="form-section-title">📸 Foto de Perfil</div>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--spacing-4)' }}>
          <div style={{ textAlign: 'center' }}>
            <PhotoUpload
              fotoUrl={fotoUrl}
              iniciales={`${formData.nombres?.[0] || ''}${formData.apellidos?.[0] || ''}`.toUpperCase() || '👤'}
              onUpload={handleFotoUpload}
              editable={!!initialData?.id}
              ariaLabel="Foto de perfil del docente"
            />
            {!initialData?.id && (
              <small style={{ display: 'block', marginTop: 'var(--spacing-2)', color: 'var(--text-secondary)' }}>
                Podrás subir la foto después de crear el registro
              </small>
            )}
          </div>
        </div>
      </div>

      <div className="form-section">
        <div className="form-section-title">📋 Información Personal</div>
        <div className="form-row">
          <Input
            label="Código (autogenerado)"
            name="codigo"
            value={cargandoCodigo ? 'Generando…' : formData.codigo}
            onChange={handleChange}
            error={errors.codigo}
            required
            disabled
            aria-label="Código del docente"
          />
          <Input
            label="Nombres"
            name="nombres"
            value={formData.nombres}
            onChange={handleChange}
            error={errors.nombres}
            required
            aria-label="Nombres del docente"
          />
        </div>
        <div className="form-row">
          <Input
            label="Apellidos"
            name="apellidos"
            value={formData.apellidos}
            onChange={handleChange}
            error={errors.apellidos}
            required
            aria-label="Apellidos del docente"
          />
          <Input
            label="Fecha de Nacimiento"
            name="fecha_nacimiento"
            type="date"
            value={formData.fecha_nacimiento}
            onChange={handleChange}
            aria-label="Fecha de nacimiento del docente"
          />
        </div>
      </div>

      <div className="form-section">
        <div className="form-section-title">📄 Documentación</div>
        <div className="form-row">
          <Select
            label="Tipo de Documento"
            name="tipo_documento"
            value={formData.tipo_documento}
            onChange={handleChange}
            options={[
              { value: 'DNI', label: 'DNI' },
              { value: 'CE', label: 'Carné de Extranjería' },
              { value: 'PAS', label: 'Pasaporte' }
            ]}
            aria-label="Tipo de documento"
          />
          <Input
            label="Número de Documento"
            name="numero_documento"
            value={formData.numero_documento}
            onChange={handleChange}
            error={errors.numero_documento}
            required
            disabled={!!initialData?.id}
            aria-label="Número de documento"
          />
        </div>
      </div>

      <div className="form-section">
        <div className="form-section-title">📞 Contacto</div>
        <div className="form-row">
          <Input
            label="Teléfono"
            name="telefono"
            value={formData.telefono}
            onChange={handleChange}
            aria-label="Teléfono del docente"
          />
          <Input
            label="Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            aria-label="Email del docente"
          />
        </div>
        <Input
          label="Dirección"
          name="direccion"
          value={formData.direccion}
          onChange={handleChange}
          aria-label="Dirección del docente"
        />
      </div>

      <div className="form-section">
        <div className="form-section-title">🎓 Información Profesional</div>
        <div className="form-row">
          <Input
            label="Especialidad"
            name="especialidad"
            value={formData.especialidad}
            onChange={handleChange}
            aria-label="Especialidad del docente"
          />
          <Select
            label="Estado"
            name="estado"
            value={formData.estado}
            onChange={handleChange}
            options={[
              { value: 'ACTIVO', label: 'Activo' },
              { value: 'INACTIVO', label: 'Inactivo' }
            ]}
            aria-label="Estado del docente"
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
        .docente-form {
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

export default DocenteForm;