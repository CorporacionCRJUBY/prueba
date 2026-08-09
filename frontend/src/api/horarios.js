// src/api/horarios.js
import api from './axios';

const horariosApi = {
  getByEstudiante: (estudianteId) => {
    return api.get(`/horarios/${estudianteId}`);
  },

  create: (estudianteId, data) => {
    return api.post(`/horarios/${estudianteId}`, data);
  },

  update: (estudianteId, horarioId, data) => {
    return api.put(`/horarios/${estudianteId}/${horarioId}`, data);
  },

  delete: (estudianteId, horarioId) => {
    return api.delete(`/horarios/${estudianteId}/${horarioId}`);
  },
};

export default horariosApi;
