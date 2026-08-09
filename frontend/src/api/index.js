// src/api/index.js
import authApi from './auth.js';
import estudiantesApi from './estudiantes.js';
import docentesApi from './docentes.js';
import cursosApi from './cursos.js';
import evaluacionesApi from './evaluaciones.js';
import asistenciasApi from './asistencias.js';
import pensionesApi from './pensiones.js';
import pagosApi from './pagos.js';
import dashboardApi from './dashboard.js';
import fichasMedicasApi from './fichasMedicas.js';
import usuariosApi from './usuarios.js';
import horariosApi from './horarios.js';
import api from './axios.js';

// Exportaciones nombradas
export { 
  authApi,
  estudiantesApi,
  docentesApi,
  cursosApi,
  evaluacionesApi,
  asistenciasApi,
  pensionesApi,
  pagosApi,
  dashboardApi,
  fichasMedicasApi,
  usuariosApi,
  horariosApi,
  api,
};

// Exportación por defecto
export default {
  authApi,
  estudiantesApi,
  docentesApi,
  cursosApi,
  evaluacionesApi,
  asistenciasApi,
  pensionesApi,
  pagosApi,
  dashboardApi,
  fichasMedicasApi,
  usuariosApi,
  horariosApi,
  api,
};