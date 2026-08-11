/**
 * ============================================
 * PENSIONES · API de pensiones y cuotas
 * ============================================
 * Servicio de cliente para el recurso /pensiones.
 * Operaciones CRUD + gestión de cuotas + generación masiva.
 */

import api from './axios';

export default {
  getAll: (params) => api.get('/pensiones', { params }),
  getById: (id) => api.get(`/pensiones/${id}`),
  create: (data) => api.post('/pensiones', data),
  update: (id, data) => api.put(`/pensiones/${id}`, data),
  delete: (id) => api.delete(`/pensiones/${id}`),
  getCuotas: (id) => api.get(`/pensiones/${id}/cuotas`),
  generarCuotas: (id, data) => api.post(`/pensiones/${id}/generar-cuotas`, data),
};