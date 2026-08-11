/**
 * ============================================
 * CONFIG · Configuración central de la API
 * ============================================
 * Define la URL base de la API, timeouts y endpoints canónicos.
 * Resuelve automáticamente la baseURL según el entorno
 * (VITE_API_URL o relativa /api).
 */

// Puerto donde corre el backend (Express). Si lo cambias en backend/.env,
// cambialo también acá o usá VITE_API_URL para no depender de esto.
const BACKEND_PORT = 3000;

/**
 * Resuelve la URL base de la API automáticamente según desde dónde se
 * esté abriendo el frontend:
 * - Si existe VITE_API_URL (recomendado en producción / cuando el backend
 *   vive en otro servidor), se usa esa, tal cual.
 * - Si no, se usa el MISMO host desde el que el navegador cargó la página
 *   (window.location.hostname), cambiando solo el puerto al del backend.
 *   Así, si abrís el sitio en la compu como http://localhost:5173, la API
 *   apunta a http://localhost:5000/api; y si lo abrís desde el celular
 *   como http://192.168.1.5:5173, la API apunta automáticamente a
 *   http://192.168.1.5:5000/api (siempre que el backend corra en esa
 *   misma máquina).
 */
const resolveApiBaseUrl = () => {
  return '/api';
};

const resolveWsBaseUrl = () => {
  return '/';
};

export const API_CONFIG = {
  baseURL: resolveApiBaseUrl(),
  wsURL: resolveWsBaseUrl(),
  
  timeout: 30000,
  uploadTimeout: 60000,
  
  headers: {
    'Content-Type': 'application/json',
  },
  
  endpoints: {
    auth: {
      login: '/auth/login',
      register: '/auth/register',
      me: '/auth/me',
      changePassword: '/auth/change-password',
      logout: '/auth/logout',
    },
    estudiantes: {
      base: '/estudiantes',
      stats: '/estudiantes/stats',
      expediente: (id) => `/estudiantes/${id}/expediente`,
    },
    docentes: {
      base: '/docentes',
      stats: '/docentes/stats',
      cursos: (id) => `/docentes/${id}/cursos`,
    },
    cursos: {
      base: '/cursos',
      estudiantes: (id) => `/cursos/${id}/estudiantes`,
    },
    asistencias: {
      base: '/asistencias',
      stats: '/asistencias/stats',
      masivo: '/asistencias/masivo',
    },
    evaluaciones: {
      base: '/evaluaciones',
      notas: (id) => `/evaluaciones/${id}/notas`,
      publicar: (id) => `/evaluaciones/${id}/publicar`,
    },
    pensiones: {
      base: '/pensiones',
      cuotas: (id) => `/pensiones/${id}/cuotas`,
      generarCuotas: (id) => `/pensiones/${id}/generar-cuotas`,
    },
    pagos: {
      base: '/pagos',
      stats: '/pagos/stats',
    },
    dashboard: {
      general: '/dashboard/general',
      academic: '/dashboard/academic',
      financial: '/dashboard/financial',
    },
    fichasMedicas: {
      base: (id) => `/fichas-medicas/${id}`,
    },
    docentes_foto: (id) => `/docentes/${id}/foto`,
    estudiantes_foto: (id) => `/estudiantes/${id}/foto`,
    usuarios: {
      base: '/usuarios',
      estado: (id) => `/usuarios/${id}/estado`,
    },
  },
};

export default API_CONFIG;