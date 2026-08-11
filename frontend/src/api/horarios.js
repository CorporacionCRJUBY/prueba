/**
 * ============================================
 * HORARIOS · API de horarios de estudiantes
 * ============================================
 * Servicio de cliente para el recurso /horarios.
 * Operaciones CRUD anidadas por estudiante.
 */

import api from './axios';

const horariosApi = {
  getByEstudiante: (estudianteId) => {
    return api.get(`/horarios/${estudianteId}`);
  },

  create: (estudianteId, data) => {
    return api.post(`/horarios/${estudianteId}`, data);
  },

  update: (estudianteId, horarioId, data) => {
    return api.put(`/horarios/${estudianteId}/${horarioId}`, data);
  },

  delete: (estudianteId, horarioId) => {
    return api.delete(`/horarios/${estudianteId}/${horarioId}`);
  },
};

export default horariosApi;
