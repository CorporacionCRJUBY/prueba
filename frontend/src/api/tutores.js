/**
 * ============================================
 * TUTORES · API de buscador de tutores/guardianes
 * ============================================
 * Servicio de cliente para el recurso /tutores.
 * Búsqueda por nombre/documento/teléfono/email,
 * consulta por cédula con tarjetas QR virtuales.
 */

import api from './axios';

export default {
  getAll: (params) => api.get('/tutores', { params }),
  search: (q) => api.get('/tutores/search', { params: { q } }),
  getByCedula: (documento) => api.get(`/tutores/cedula/${documento}`),
};
