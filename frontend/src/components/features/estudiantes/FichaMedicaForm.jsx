/**
 * ============================================
 * FICHA MEDICA FORM - Formulario de ficha médica
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../common/Modal';
import Input from '../../common/Input';
import Select from '../../common/Select';
import Button from '../../common/Button';
import { fichasMedicasApi } from '../../../api';

const TIPOS_SANGRE = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const emptyForm = {
  tipo_sangre: '',
  alergias: '',
  condiciones_medicas: '',
  medicamentos_actuales: '',
  discapacidades: '',
  contacto_emergencia_nombre: '',
  contacto_emergencia_telefono: '',
  contacto_emergencia_relacion: '',
  seguro_medico: '',
  numero_poliza: '',
  medico_tratante: '',
  telefono_medico: '',
  observaciones: ''
};

const FichaMedicaForm = ({ isOpen, onClose, estudianteId, fichaMedica, onSaved }) => {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm({ ...emptyForm, ...(fichaMedica || {}) });
    }
  }, [isOpen, fichaMedica]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await fichasMedicasApi.guardar(estudianteId, form);
      toast.success('Ficha médica guardada correctamente');
      onSaved?.();
      onClose();
    } catch (error) {
      console.error('Error guardando ficha médica:', error);
      toast.error(error.response?.data?.message || 'Error al guardar la ficha médica');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="🩺 Ficha Médica del Estudiante"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={saving}>
            Guardar Ficha Médica
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="ficha-medica-form">
        <div className="form-section">
          <div className="form-section-title">Datos clínicos</div>
          <div className="form-row">
            <Select
              label="Tipo de sangre"
              name="tipo_sangre"
              value={form.tipo_sangre}
              onChange={handleChange}
              placeholder="Seleccionar..."
              options={TIPOS_SANGRE.map((t) => ({ value: t, label: t }))}
              aria-label="Tipo de sangre"
            />
            <Input
              label="Seguro médico"
              name="seguro_medico"
              value={form.seguro_medico}
              onChange={handleChange}
              placeholder="EPS / Aseguradora"
              aria-label="Seguro médico"
            />
          </div>
          <div className="form-row">
            <Input
              label="Número de póliza"
              name="numero_poliza"
              value={form.numero_poliza}
              onChange={handleChange}
              aria-label="Número de póliza"
            />
            <Input
              label="Médico tratante"
              name="medico_tratante"
              value={form.medico_tratante}
              onChange={handleChange}
              aria-label="Médico tratante"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="alergias">Alergias</label>
            <textarea
              id="alergias"
              name="alergias"
              className="form-control"
              rows={2}
              placeholder="Ej: Alergia a la penicilina, polen, maní..."
              value={form.alergias}
              onChange={handleChange}
              aria-label="Alergias"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="condiciones_medicas">Condiciones médicas</label>
            <textarea
              id="condiciones_medicas"
              name="condiciones_medicas"
              className="form-control"
              rows={2}
              placeholder="Ej: Asma, diabetes, epilepsia..."
              value={form.condiciones_medicas}
              onChange={handleChange}
              aria-label="Condiciones médicas"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="medicamentos_actuales">Medicamentos actuales</label>
            <textarea
              id="medicamentos_actuales"
              name="medicamentos_actuales"
              className="form-control"
              rows={2}
              value={form.medicamentos_actuales}
              onChange={handleChange}
              aria-label="Medicamentos actuales"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="discapacidades">Discapacidades / necesidades especiales</label>
            <textarea
              id="discapacidades"
              name="discapacidades"
              className="form-control"
              rows={2}
              value={form.discapacidades}
              onChange={handleChange}
              aria-label="Discapacidades"
            />
          </div>
        </div>

        <div className="form-section">
          <div className="form-section-title">Contacto de emergencia</div>
          <div className="form-row">
            <Input
              label="Nombre completo"
              name="contacto_emergencia_nombre"
              value={form.contacto_emergencia_nombre}
              onChange={handleChange}
              aria-label="Nombre de contacto de emergencia"
            />
            <Input
              label="Teléfono"
              name="contacto_emergencia_telefono"
              value={form.contacto_emergencia_telefono}
              onChange={handleChange}
              aria-label="Teléfono de contacto de emergencia"
            />
          </div>
          <Input
            label="Relación con el estudiante"
            name="contacto_emergencia_relacion"
            value={form.contacto_emergencia_relacion}
            onChange={handleChange}
            placeholder="Ej: Madre, padre, tutor..."
            aria-label="Relación con el estudiante"
          />
        </div>

        <div className="form-section">
          <div className="form-section-title">Otros</div>
          <Input
            label="Teléfono del médico tratante"
            name="telefono_medico"
            value={form.telefono_medico}
            onChange={handleChange}
            aria-label="Teléfono del médico tratante"
          />
          <div className="form-group">
            <label className="form-label" htmlFor="observaciones">Observaciones generales</label>
            <textarea
              id="observaciones"
              name="observaciones"
              className="form-control"
              rows={2}
              value={form.observaciones}
              onChange={handleChange}
              aria-label="Observaciones generales"
            />
          </div>
        </div>
      </form>

    </Modal>
  );
};

export default FichaMedicaForm;