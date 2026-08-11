/**
 * ============================================
 * USUARIOS · API de usuarios del sistema
 * ============================================
 * Servicio de cliente para el recurso /usuarios.
 * Operaciones CRUD + cambio de estado (activo/inactivo).
 */

import api from './axios';

const usuariosApi = {
  getAll: (params = {}) => api.get('/usuarios', { params }),
  getById: (id) => api.get(`/usuarios/${id}`),
  create: (data) => api.post('/usuarios', data),
  update: (id, data) => api.put(`/usuarios/${id}`, data),
  setActivo: (id, activo) => api.patch(`/usuarios/${id}/estado`, { activo }),
};

export default usuariosApi;