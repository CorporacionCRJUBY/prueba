/**
 * ============================================
 * ASISTENCIAS · API de asistencia escolar
 * ============================================
 * Servicio de cliente para el recurso /asistencias.
 * Operaciones CRUD + registro masivo + estadísticas.
 * Todas las peticiones pasan por el adaptador browser (SQLite WASM).
 */

import api from './axios';

export default {
  getAll: (params) => api.get('/asistencias', { params }),
  getById: (id) => api.get(`/asistencias/${id}`),
  create: (data) => api.post('/asistencias', data),
  update: (id, data) => api.put(`/asistencias/${id}`, data),
  delete: (id) => api.delete(`/asistencias/${id}`),
  getStats: (params) => api.get('/asistencias/stats', { params }),
  registerMassive: (data) => api.post('/asistencias/masivo', data),
  toggleBloqueo: (id, bloqueado) => api.put(`/asistencias/${id}/bloqueo`, { bloqueado }),
};