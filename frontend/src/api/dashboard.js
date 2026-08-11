/**
 * ============================================
 * DASHBOARD · API de métricas del panel
 * ============================================
 * Servicio de cliente para /dashboard.
 * Endpoints: general, academic, financial.
 */

import api from './axios';

export default {
  getGeneral: () => api.get('/dashboard/general'),
  getAcademic: () => api.get('/dashboard/academic'),
  getFinancial: () => api.get('/dashboard/financial'),
};