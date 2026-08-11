/**
 * ============================================
 * PAGOS · API de pagos
 * ============================================
 * Servicio de cliente para el recurso /pagos.
 * Operaciones CRUD + estadísticas.
 */

import api from './axios';

export default {
  getAll: (params) => api.get('/pagos', { params }),
  getById: (id) => api.get(`/pagos/${id}`),
  create: (data) => api.post('/pagos', data),
  update: (id, data) => api.put(`/pagos/${id}`, data),
  delete: (id) => api.delete(`/pagos/${id}`),
  getStats: (params) => api.get('/pagos/stats', { params }),
};