/**
 * ============================================
 * PAGES - INDEX
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 * 
 * Punto de entrada para todas las páginas
 * ============================================
 */

// Auth Pages
export { default as Login } from './Login.jsx';
export { default as Register } from './Register.jsx';

// Admin Pages
export { default as AdminDashboard } from './Admin/Dashboard.jsx';
export { default as AdminEstudiantes } from './Admin/Estudiantes.jsx';
export { default as AdminDocentes } from './Admin/Docentes.jsx';
export { default as AdminCursos } from './Admin/Cursos.jsx';
export { default as AdminEvaluaciones } from './Admin/Evaluaciones.jsx';
export { default as AdminAsistencias } from './Admin/Asistencias.jsx';
export { default as AdminPensiones } from './Admin/Pensiones.jsx';
export { default as AdminPagos } from './Admin/Pagos.jsx';
export { default as AdminUsuarios } from './Admin/Usuarios.jsx';

// Docente Pages
export { default as DocenteDashboard } from './Docente/Dashboard.jsx';
export { default as DocenteCursos } from './Docente/Cursos.jsx';
export { default as DocenteEvaluaciones } from './Docente/Evaluaciones.jsx';
export { default as DocenteAsistencias } from './Docente/Asistencias.jsx';

// Estudiante Pages
export { default as EstudianteDashboard } from './Estudiante/Dashboard.jsx';
export { default as EstudianteNotas } from './Estudiante/Notas.jsx';
export { default as EstudianteAsistencias } from './Estudiante/Asistencias.jsx';
export { default as EstudianteHorario } from './Estudiante/Horario.jsx';

// Padres Pages
export { default as PadresDashboard } from './Padres/Dashboard.jsx';
export { default as PadresSeguimiento } from './Padres/Seguimiento.jsx';
export { default as PadresPagos } from './Padres/Pagos.jsx';