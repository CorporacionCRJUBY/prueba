/**
 * ============================================
 * DOCENTES · API de docentes
 * ============================================
 * Servicio de cliente para el recurso /docentes.
 * Operaciones CRUD + estadísticas + cursos asignados +
 * siguiente código + subida de foto.
 */

import api from './axios';

export default {
  getAll: (params) => api.get('/docentes', { params }),
  getById: (id) => api.get(`/docentes/${id}`),
  create: (data) => api.post('/docentes', data),
  update: (id, data) => api.put(`/docentes/${id}`, data),
  delete: (id) => api.delete(`/docentes/${id}`),
  getStats: () => api.get('/docentes/stats'),
  getCursos: (id) => api.get(`/docentes/${id}/cursos`),
  getSiguienteCodigo: () => api.get('/docentes/siguiente-codigo'),
  uploadFoto: (id, fotoBase64) => api.put(`/docentes/${id}/foto`, { foto: fotoBase64 }),
  getProfile: (id) => api.get(`/docentes/${id}/perfil`),
  getAsistencias: (id) => api.get(`/docentes/${id}/asistencias`),
};