/**
 * ============================================
 * EVALUACIONES · API de evaluaciones y notas
 * ============================================
 * Servicio de cliente para el recurso /evaluaciones.
 * Operaciones CRUD + gestión de notas + publicación de evaluaciones.
 */

import api from './axios';

export default {
  getAll: (params) => api.get('/evaluaciones', { params }),
  getById: (id) => api.get(`/evaluaciones/${id}`),
  create: (data) => api.post('/evaluaciones', data),
  update: (id, data) => api.put(`/evaluaciones/${id}`, data),
  delete: (id) => api.delete(`/evaluaciones/${id}`),
  getNotas: (id) => api.get(`/evaluaciones/${id}/notas`),
  getNotasByEstudiante: (estudiante_id) => api.get('/evaluaciones/notas', { params: { estudiante_id } }),
  registrarNotas: (id, notas) => api.post(`/evaluaciones/${id}/notas`, { notas }),
  publicar: (id) => api.post(`/evaluaciones/${id}/publicar`),
};