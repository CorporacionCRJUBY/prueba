/**
 * ============================================
 * HORARIOS GENERALES · API de horarios generales
 * ============================================
 * Servicio de cliente para el recurso /horarios-generales.
 * Operaciones CRUD + filtro por docente.
 */

import api from './axios';

export default {
  getAll: (params) => api.get('/horarios-generales', { params }),
  getById: (id) => api.get(`/horarios-generales/${id}`),
  getByDocente: (docenteId) => api.get(`/horarios-generales/docente/${docenteId}`),
  create: (data) => api.post('/horarios-generales', data),
  update: (id, data) => api.put(`/horarios-generales/${id}`, data),
  delete: (id) => api.delete(`/horarios-generales/${id}`),
};
