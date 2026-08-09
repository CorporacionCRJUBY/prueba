/**
 * ============================================
 * ESTUDIANTE FORM - Formulario de estudiantes
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { estudiantesApi } from '../../../api';
import Input from '../../common/Input';
import Select from '../../common/Select';
import Button from '../../common/Button';
import PhotoUpload from '../../common/PhotoUpload';
import toast from 'react-hot-toast';

const EstudianteForm = ({ initialData, onSuccess, onCancel }) => {
  const [loading, setLoading] = useState(false);
  const [cargandoCodigo, setCargandoCodigo] = useState(!initialData?.id);
  const [fotoUrl, setFotoUrl] = useState(initialData?.foto_url || null);
  const [formData, setFormData] = useState({
    codigo: initialData?.codigo || '',
    nombres: initialData?.nombres || '',
    apellidos: initialData?.apellidos || '',
    fecha_nacimiento: initialData?.fecha_nacimiento || '',
    genero: initialData?.genero || '',
    tipo_documento: initialData?.tipo_documento || 'DNI',
    numero_documento: initialData?.numero_documento || '',
    direccion: initialData?.direccion || '',
    telefono: initialData?.telefono || '',
    email: initialData?.email || '',
    grado_id: initialData?.grado_id || '',
    seccion_id: initialData?.seccion_id || '',
    estado: initialData?.estado || 'ACTIVO',
    // Información personal ampliada
    lugar_nacimiento: initialData?.lugar_nacimiento || '',
    nacionalidad: initialData?.nacionalidad || 'Peruana',
    idioma_domicilio: initialData?.idioma_domicilio || '',
    // Padre
    padre_nombre: initialData?.padre_nombre || '',
    padre_apellidos: initialData?.padre_apellidos || '',
    padre_telefono: initialData?.padre_telefono || '',
    padre_email: initialData?.padre_email || '',
    padre_ocupacion: initialData?.padre_ocupacion || '',
    // Madre
    madre_nombre: initialData?.madre_nombre || '',
    madre_apellidos: initialData?.madre_apellidos || '',
    madre_telefono: initialData?.madre_telefono || '',
    madre_email: initialData?.madre_email || '',
    madre_ocupacion: initialData?.madre_ocupacion || '',
    // Encargado
    encargado_nombre: initialData?.encargado_nombre || '',
    encargado_apellidos: initialData?.encargado_apellidos || '',
    encargado_parentesco: initialData?.encargado_parentesco || '',
    encargado_telefono: initialData?.encargado_telefono || '',
    encargado_email: initialData?.encargado_email || '',
    encargado_direccion: initialData?.encargado_direccion || '',
    encargado_ocupacion: initialData?.encargado_ocupacion || '',
    encargado_documento_tipo: initialData?.encargado_documento_tipo || 'DNI',
    encargado_documento_numero: initialData?.encargado_documento_numero || '',
    // Observaciones
    observaciones_generales: initialData?.observaciones_generales || '',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData?.id) {return;}
    (async () => {
      try {
        setCargandoCodigo(true);
        const response = await estudiantesApi.getSiguienteCodigo();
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
      toast.error('Primero guarda al estudiante para poder subir su foto');
      return;
    }
    const response = await estudiantesApi.uploadFoto(initialData.id, base64);
    setFotoUrl(response.data?.foto_url || base64);
  };

  const gradoOptions = [
    { value: '1', label: '1° Primaria' },
    { value: '2', label: '2° Primaria' },
    { value: '3', label: '3° Primaria' },
    { value: '4', label: '4° Primaria' },
    { value: '5', label: '5° Primaria' },
    { value: '6', label: '6° Primaria' },
    { value: '7', label: '1° Secundaria' },
    { value: '8', label: '2° Secundaria' },
    { value: '9', label: '3° Secundaria' },
    { value: '10', label: '4° Secundaria' },
    { value: '11', label: '5° Secundaria' },
  ];

  const seccionOptions = [
    { value: '1', label: '1° Secundaria A' },
    { value: '2', label: '1° Secundaria B' },
    { value: '3', label: '2° Secundaria A' },
    { value: '4', label: '2° Secundaria B' },
    { value: '5', label: '3° Secundaria A' },
    { value: '6', label: '3° Secundaria B' },
    { value: '7', label: '4° Secundaria A' },
    { value: '8', label: '5° Secundaria A' },
  ];

  const parentescoOptions = [
    { value: '', label: 'Seleccionar…' },
    { value: 'Padre', label: 'Padre' },
    { value: 'Madre', label: 'Madre' },
    { value: 'Abuelo', label: 'Abuelo/a' },
    { value: 'Tío', label: 'Tío/a' },
    { value: 'Hermano', label: 'Hermano/a' },
    { value: 'Tutor Legal', label: 'Tutor Legal' },
    { value: 'Otro', label: 'Otro' },
  ];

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
    if (!formData.fecha_nacimiento) {newErrors.fecha_nacimiento = 'La fecha de nacimiento es requerida';}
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
        await estudiantesApi.update(initialData.id, formData);
        toast.success('Estudiante actualizado exitosamente');
      } else {
        await estudiantesApi.create(formData);
        toast.success('Estudiante creado exitosamente');
      }
      onSuccess();
    } catch (error) {
      const message = error.response?.data?.message || 'Error al guardar estudiante';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="estudiante-form">
      <div className="form-section">
        <div className="form-section-title">📷 Foto de Perfil</div>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--spacing-4)' }}>
          <div style={{ textAlign: 'center' }}>
            <PhotoUpload
              fotoUrl={fotoUrl}
              iniciales={`${formData.nombres?.[0] || ''}${formData.apellidos?.[0] || ''}`.toUpperCase() || '👤'}
              onUpload={handleFotoUpload}
              editable={!!initialData?.id}
              ariaLabel="Foto de perfil del estudiante"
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
            aria-label="Código del estudiante"
          />
          <Input
            label="Nombres"
            name="nombres"
            value={formData.nombres}
            onChange={handleChange}
            error={errors.nombres}
            required
            aria-label="Nombres del estudiante"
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
            aria-label="Apellidos del estudiante"
          />
          <Input
            label="Fecha de Nacimiento"
            name="fecha_nacimiento"
            type="date"
            value={formData.fecha_nacimiento}
            onChange={handleChange}
            error={errors.fecha_nacimiento}
            required
            aria-label="Fecha de nacimiento del estudiante"
          />
        </div>
        <div className="form-row">
          <Select
            label="Género"
            name="genero"
            value={formData.genero}
            onChange={handleChange}
            options={[
              { value: 'M', label: 'Masculino' },
              { value: 'F', label: 'Femenino' }
            ]}
            aria-label="Género del estudiante"
          />
          <Input
            label="Lugar de Nacimiento"
            name="lugar_nacimiento"
            value={formData.lugar_nacimiento}
            onChange={handleChange}
            placeholder="Ciudad, Departamento"
            aria-label="Lugar de nacimiento del estudiante"
          />
        </div>
        <div className="form-row">
          <Input
            label="Nacionalidad"
            name="nacionalidad"
            value={formData.nacionalidad}
            onChange={handleChange}
            aria-label="Nacionalidad del estudiante"
          />
          <Input
            label="Idioma del Domicilio"
            name="idioma_domicilio"
            value={formData.idioma_domicilio}
            onChange={handleChange}
            placeholder="Ej. Español, Quechua"
            aria-label="Idioma hablado en el domicilio"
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
            aria-label="Teléfono del estudiante"
          />
          <Input
            label="Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            aria-label="Email del estudiante"
          />
        </div>
        <Input
          label="Dirección"
          name="direccion"
          value={formData.direccion}
          onChange={handleChange}
          aria-label="Dirección del estudiante"
        />
      </div>

      <div className="form-section">
        <div className="form-section-title">🎓 Información Académica</div>
        <div className="form-row">
          <Select
            label="Grado"
            name="grado_id"
            value={formData.grado_id}
            onChange={handleChange}
            options={gradoOptions}
            placeholder="Seleccionar grado"
            aria-label="Grado del estudiante"
          />
          <Select
            label="Sección"
            name="seccion_id"
            value={formData.seccion_id}
            onChange={handleChange}
            options={seccionOptions}
            placeholder="Seleccionar sección"
            aria-label="Sección del estudiante"
          />
        </div>
        <Select
          label="Estado"
          name="estado"
          value={formData.estado}
          onChange={handleChange}
          options={[
            { value: 'ACTIVO', label: 'Activo' },
            { value: 'INACTIVO', label: 'Inactivo' },
            { value: 'EGRESADO', label: 'Egresado' },
            { value: 'RETIRADO', label: 'Retirado' }
          ]}
          aria-label="Estado del estudiante"
        />
      </div>

      <div className="form-section">
        <div className="form-section-title">👨 Información del Padre</div>
        <div className="form-row">
          <Input
            label="Nombres"
            name="padre_nombre"
            value={formData.padre_nombre}
            onChange={handleChange}
            aria-label="Nombres del padre"
          />
          <Input
            label="Apellidos"
            name="padre_apellidos"
            value={formData.padre_apellidos}
            onChange={handleChange}
            aria-label="Apellidos del padre"
          />
        </div>
        <div className="form-row">
          <Input
            label="Teléfono"
            name="padre_telefono"
            value={formData.padre_telefono}
            onChange={handleChange}
            aria-label="Teléfono del padre"
          />
          <Input
            label="Email"
            name="padre_email"
            type="email"
            value={formData.padre_email}
            onChange={handleChange}
            aria-label="Email del padre"
          />
        </div>
        <Input
          label="Ocupación"
          name="padre_ocupacion"
          value={formData.padre_ocupacion}
          onChange={handleChange}
          aria-label="Ocupación del padre"
        />
      </div>

      <div className="form-section">
        <div className="form-section-title">👩 Información de la Madre</div>
        <div className="form-row">
          <Input
            label="Nombres"
            name="madre_nombre"
            value={formData.madre_nombre}
            onChange={handleChange}
            aria-label="Nombres de la madre"
          />
          <Input
            label="Apellidos"
            name="madre_apellidos"
            value={formData.madre_apellidos}
            onChange={handleChange}
            aria-label="Apellidos de la madre"
          />
        </div>
        <div className="form-row">
          <Input
            label="Teléfono"
            name="madre_telefono"
            value={formData.madre_telefono}
            onChange={handleChange}
            aria-label="Teléfono de la madre"
          />
          <Input
            label="Email"
            name="madre_email"
            type="email"
            value={formData.madre_email}
            onChange={handleChange}
            aria-label="Email de la madre"
          />
        </div>
        <Input
          label="Ocupación"
          name="madre_ocupacion"
          value={formData.madre_ocupacion}
          onChange={handleChange}
          aria-label="Ocupación de la madre"
        />
      </div>

      <div className="form-section">
        <div className="form-section-title">🛡️ Encargado / Apoderado</div>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', margin: '0 0 var(--spacing-3)' }}>
          Persona responsable del estudiante (puede ser el padre, madre u otro familiar).
        </p>
        <div className="form-row">
          <Input
            label="Nombres"
            name="encargado_nombre"
            value={formData.encargado_nombre}
            onChange={handleChange}
            aria-label="Nombres del encargado"
          />
          <Input
            label="Apellidos"
            name="encargado_apellidos"
            value={formData.encargado_apellidos}
            onChange={handleChange}
            aria-label="Apellidos del encargado"
          />
        </div>
        <div className="form-row">
          <Select
            label="Parentesco"
            name="encargado_parentesco"
            value={formData.encargado_parentesco}
            onChange={handleChange}
            options={parentescoOptions}
            aria-label="Parentesco del encargado"
          />
          <Input
            label="Teléfono"
            name="encargado_telefono"
            value={formData.encargado_telefono}
            onChange={handleChange}
            aria-label="Teléfono del encargado"
          />
        </div>
        <div className="form-row">
          <Input
            label="Email"
            name="encargado_email"
            type="email"
            value={formData.encargado_email}
            onChange={handleChange}
            aria-label="Email del encargado"
          />
          <Input
            label="Ocupación"
            name="encargado_ocupacion"
            value={formData.encargado_ocupacion}
            onChange={handleChange}
            aria-label="Ocupación del encargado"
          />
        </div>
        <div className="form-row">
          <Select
            label="Tipo de Documento del Encargado"
            name="encargado_documento_tipo"
            value={formData.encargado_documento_tipo}
            onChange={handleChange}
            options={[
              { value: 'DNI', label: 'DNI' },
              { value: 'CE', label: 'Carné de Extranjería' },
              { value: 'PAS', label: 'Pasaporte' }
            ]}
            aria-label="Tipo de documento del encargado"
          />
          <Input
            label="N° de Documento del Encargado"
            name="encargado_documento_numero"
            value={formData.encargado_documento_numero}
            onChange={handleChange}
            aria-label="Número de documento del encargado"
          />
        </div>
        <Input
          label="Dirección del Encargado"
          name="encargado_direccion"
          value={formData.encargado_direccion}
          onChange={handleChange}
          aria-label="Dirección del encargado"
        />
      </div>

      <div className="form-section">
        <div className="form-section-title">📝 Observaciones Generales</div>
        <Input
          label="Observaciones"
          name="observaciones_generales"
          value={formData.observaciones_generales}
          onChange={handleChange}
          placeholder="Notas adicionales sobre el estudiante…"
          aria-label="Observaciones generales"
        />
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
        .estudiante-form {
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

export default EstudianteForm;