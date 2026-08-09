// src/api/dashboard.js
import api from './axios';

export default {
  getGeneral: () => api.get('/dashboard/general'),
  getAcademic: () => api.get('/dashboard/academic'),
  getFinancial: () => api.get('/dashboard/financial'),
};