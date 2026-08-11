/**
 * ============================================
 * SUCURSALES · API de sucursales
 * ============================================
 * Servicio de cliente para el recurso /sucursales.
 * Operaciones CRUD + estadísticas.
 */

import api from './axios';

export default {
  getAll: (params) => api.get('/sucursales', { params }),
  getById: (id) => api.get(`/sucursales/${id}`),
  create: (data) => api.post('/sucursales', data),
  update: (id, data) => api.put(`/sucursales/${id}`, data),
  delete: (id) => api.delete(`/sucursales/${id}`),
  getStats: (id) => api.get(`/sucursales/${id}/stats`),
};
