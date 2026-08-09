// src/api/fichasMedicas.js
import api from './axios';

const fichasMedicasApi = {
  getByEstudiante: (estudianteId) => api.get(`/fichas-medicas/${estudianteId}`),
  guardar: (estudianteId, data) => api.put(`/fichas-medicas/${estudianteId}`, data),
  eliminar: (estudianteId) => api.delete(`/fichas-medicas/${estudianteId}`),
};

export default fichasMedicasApi;