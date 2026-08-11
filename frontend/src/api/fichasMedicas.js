/**
 * ============================================
 * FICHAS MÉDICAS · API de fichas médicas de estudiantes
 * ============================================
 * Servicio de cliente para el recurso /fichas-medicas.
 * Operaciones: obtener, guardar, eliminar por estudiante.
 */

import api from './axios';

const fichasMedicasApi = {
  getByEstudiante: (estudianteId) => api.get(`/fichas-medicas/${estudianteId}`),
  guardar: (estudianteId, data) => api.put(`/fichas-medicas/${estudianteId}`, data),
  eliminar: (estudianteId) => api.delete(`/fichas-medicas/${estudianteId}`),
};

export default fichasMedicasApi;