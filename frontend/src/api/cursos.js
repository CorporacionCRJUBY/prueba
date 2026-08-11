/**
 * ============================================
 * CURSOS · API de cursos académicos
 * ============================================
 * Servicio de cliente para el recurso /cursos.
 * Operaciones CRUD + listado de estudiantes por curso.
 */

import api from './axios';

export default {
  getAll: (params) => api.get('/cursos', { params }),
  getById: (id) => api.get(`/cursos/${id}`),
  create: (data) => api.post('/cursos', data),
  update: (id, data) => api.put(`/cursos/${id}`, data),
  delete: (id) => api.delete(`/cursos/${id}`),
  getEstudiantes: (id) => api.get(`/cursos/${id}/estudiantes`),
};