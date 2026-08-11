/**
 * ============================================
 * REPORTES · API de reportes financieros y de asistencia
 * ============================================
 * Servicio de cliente para el recurso /reportes.
 * Solo accesible por SUPER_ADMIN y ADMIN.
 */

import api from './axios';

export default {
  getFinanciero: (params) => api.get('/reportes/financiero', { params }),
  getAsistencia: (params) => api.get('/reportes/asistencia', { params }),
  getPlanilla: (params) => api.get('/reportes/planilla', { params }),
};
