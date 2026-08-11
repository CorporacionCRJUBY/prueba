/**
 * ============================================
 * API INDEX · Punto de entrada de la capa de API
 * ============================================
 * Agrega y re-exporta todos los servicios de API.
 * Exportaciones nombradas + exportación por defecto.
 */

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
import sucursalesApi from './sucursales.js';
import horariosGeneralesApi from './horariosGenerales.js';
import reportesApi from './reportes.js';
import tutoresApi from './tutores.js';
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
  sucursalesApi,
  horariosGeneralesApi,
  reportesApi,
  tutoresApi,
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
  sucursalesApi,
  horariosGeneralesApi,
  reportesApi,
  tutoresApi,
  api,
};
