// src/api/cursos.js
import api from './axios';

export default {
  getAll: (params) => api.get('/cursos', { params }),
  getById: (id) => api.get(`/cursos/${id}`),
  create: (data) => api.post('/cursos', data),
  update: (id, data) => api.put(`/cursos/${id}`, data),
  delete: (id) => api.delete(`/cursos/${id}`),
  getEstudiantes: (id) => api.get(`/cursos/${id}/estudiantes`),
};