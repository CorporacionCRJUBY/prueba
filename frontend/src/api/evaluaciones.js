// src/api/evaluaciones.js
import api from './axios';

export default {
  getAll: (params) => api.get('/evaluaciones', { params }),
  getById: (id) => api.get(`/evaluaciones/${id}`),
  create: (data) => api.post('/evaluaciones', data),
  update: (id, data) => api.put(`/evaluaciones/${id}`, data),
  delete: (id) => api.delete(`/evaluaciones/${id}`),
  getNotas: (id) => api.get(`/evaluaciones/${id}/notas`),
  registrarNotas: (id, notas) => api.post(`/evaluaciones/${id}/notas`, { notas }),
  publicar: (id) => api.post(`/evaluaciones/${id}/publicar`),
};