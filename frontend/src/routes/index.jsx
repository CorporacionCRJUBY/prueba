/**
 * ============================================
 * ROUTES - Configuración de rutas
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 * 
 * Configuración de todas las rutas de la aplicación
 * con lazy loading para optimización de rendimiento
 * ============================================
 */

import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import AdminLayout from '../components/layout/AdminLayout';
import AuthLayout from '../components/layout/AuthLayout';
import Spinner from '../components/common/Spinner';

// Lazy load pages for better performance
const Login = lazy(() => import('../pages/Login'));
const Register = lazy(() => import('../pages/Register'));

// Admin Pages
const AdminDashboard = lazy(() => import('../pages/Admin/Dashboard'));
const AdminEstudiantes = lazy(() => import('../pages/Admin/Estudiantes'));
const AdminDocentes = lazy(() => import('../pages/Admin/Docentes'));
const AdminCursos = lazy(() => import('../pages/Admin/Cursos'));
const AdminEvaluaciones = lazy(() => import('../pages/Admin/Evaluaciones'));
const AdminAsistencias = lazy(() => import('../pages/Admin/Asistencias'));
const AdminPensiones = lazy(() => import('../pages/Admin/Pensiones'));
const AdminPagos = lazy(() => import('../pages/Admin/Pagos'));
const AdminUsuarios = lazy(() => import('../pages/Admin/Usuarios'));

// Feature Pages (nested within admin)
const ExpedienteEstudiante = lazy(() => import('../components/features/estudiantes/ExpedienteEstudiante'));
const EstudianteFormPage = lazy(() => import('../components/features/estudiantes/EstudianteFormPage'));
const DocenteDetail = lazy(() => import('../components/features/docentes/DocenteDetail'));

// Docente Pages
const DocenteDashboard = lazy(() => import('../pages/Docente/Dashboard'));
const DocenteCursos = lazy(() => import('../pages/Docente/Cursos'));
const DocenteEvaluaciones = lazy(() => import('../pages/Docente/Evaluaciones'));
const DocenteAsistencias = lazy(() => import('../pages/Docente/Asistencias'));

// Estudiante Pages
const EstudianteDashboard = lazy(() => import('../pages/Estudiante/Dashboard'));
const EstudianteNotas = lazy(() => import('../pages/Estudiante/Notas'));
const EstudianteAsistencias = lazy(() => import('../pages/Estudiante/Asistencias'));
const EstudianteHorario = lazy(() => import('../pages/Estudiante/Horario'));

// Padres Pages
const PadresDashboard = lazy(() => import('../pages/Padres/Dashboard'));
const PadresSeguimiento = lazy(() => import('../pages/Padres/Seguimiento'));
const PadresPagos = lazy(() => import('../pages/Padres/Pagos'));

// ============================================================
// ROUTE GUARD COMPONENTS
// ============================================================

/**
 * ProtectedRoute - Componente para proteger rutas
 * Verifica autenticación y roles permitidos
 */
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div 
        className="loading-container" 
        role="status" 
        aria-live="polite"
      >
        <Spinner size="lg" label="Cargando..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.rol)) {
    // Redirigir según el rol del usuario
    const roleRoutes = {
      'SUPER_ADMIN': '/admin',
      'ADMIN': '/admin',
      'DIRECTOR': '/admin',
      'COORDINADOR': '/admin',
      'SECRETARIA': '/admin',
      'DOCENTE': '/docente',
      'ESTUDIANTE': '/estudiante',
      'PADRE': '/padres'
    };
    return <Navigate to={roleRoutes[user?.rol] || '/admin'} replace />;
  }

  return children;
};

/**
 * AdminRoute - Componente para rutas de administración
 * Solo accesible para roles administrativos
 */
const AdminRoute = ({ children }) => (
  <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA']}>
    <AdminLayout>{children}</AdminLayout>
  </ProtectedRoute>
);

/**
 * DocenteRoute - Componente para rutas de docente
 * Solo accesible para rol DOCENTE
 */
const DocenteRoute = ({ children }) => (
  <ProtectedRoute allowedRoles={['DOCENTE']}>
    <AdminLayout>{children}</AdminLayout>
  </ProtectedRoute>
);

/**
 * EstudianteRoute - Componente para rutas de estudiante
 * Solo accesible para rol ESTUDIANTE
 */
const EstudianteRoute = ({ children }) => (
  <ProtectedRoute allowedRoles={['ESTUDIANTE']}>
    <AdminLayout>{children}</AdminLayout>
  </ProtectedRoute>
);

/**
 * PadresRoute - Componente para rutas de padres
 * Solo accesible para rol PADRE
 */
const PadresRoute = ({ children }) => (
  <ProtectedRoute allowedRoles={['PADRE']}>
    <AdminLayout>{children}</AdminLayout>
  </ProtectedRoute>
);

/**
 * RequireRole - Componente para restringir rutas por rol
 * Verifica que el usuario tenga uno de los roles especificados
 */
const RequireRole = ({ roles, children }) => {
  const { user } = useAuth();
  if (!roles.includes(user?.rol)) {
    return <Navigate to="/admin" replace />;
  }
  return children;
};

// ============================================================
// APP ROUTES COMPONENT
// ============================================================

const AppRoutes = () => {
  return (
    <Suspense fallback={
      <div 
        className="loading-container" 
        role="status" 
        aria-live="polite"
      >
        <Spinner size="lg" label="Cargando página..." />
      </div>
    }>
      <Routes>
        {/* Auth Routes - Public */}
        <Route 
          path="/login" 
          element={
            <AuthLayout>
              <Login />
            </AuthLayout>
          } 
        />
        <Route 
          path="/register" 
          element={
            <AuthLayout>
              <Register />
            </AuthLayout>
          } 
        />

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/estudiantes" element={<AdminRoute><AdminEstudiantes /></AdminRoute>} />
        <Route path="/admin/estudiantes/nuevo" element={<AdminRoute><EstudianteFormPage /></AdminRoute>} />
        <Route path="/admin/estudiantes/:id/editar" element={<AdminRoute><EstudianteFormPage /></AdminRoute>} />
        <Route path="/admin/estudiantes/:id/expediente" element={<AdminRoute><ExpedienteEstudiante /></AdminRoute>} />
        <Route path="/admin/docentes" element={<AdminRoute><AdminDocentes /></AdminRoute>} />
        <Route path="/admin/docentes/:id" element={<AdminRoute><DocenteDetail /></AdminRoute>} />
        <Route path="/admin/cursos" element={<AdminRoute><AdminCursos /></AdminRoute>} />
        <Route path="/admin/evaluaciones" element={<AdminRoute><AdminEvaluaciones /></AdminRoute>} />
        <Route path="/admin/asistencias" element={<AdminRoute><AdminAsistencias /></AdminRoute>} />
        <Route path="/admin/pensiones" element={<AdminRoute><AdminPensiones /></AdminRoute>} />
        <Route path="/admin/pagos" element={<AdminRoute><AdminPagos /></AdminRoute>} />
        <Route
          path="/admin/usuarios"
          element={
            <AdminRoute>
              <RequireRole roles={['SUPER_ADMIN', 'ADMIN']}>
                <AdminUsuarios />
              </RequireRole>
            </AdminRoute>
          }
        />

        {/* Docente Routes */}
        <Route path="/docente" element={<DocenteRoute><DocenteDashboard /></DocenteRoute>} />
        <Route path="/docente/cursos" element={<DocenteRoute><DocenteCursos /></DocenteRoute>} />
        <Route path="/docente/evaluaciones" element={<DocenteRoute><DocenteEvaluaciones /></DocenteRoute>} />
        <Route path="/docente/asistencias" element={<DocenteRoute><DocenteAsistencias /></DocenteRoute>} />

        {/* Estudiante Routes */}
        <Route path="/estudiante" element={<EstudianteRoute><EstudianteDashboard /></EstudianteRoute>} />
        <Route path="/estudiante/notas" element={<EstudianteRoute><EstudianteNotas /></EstudianteRoute>} />
        <Route path="/estudiante/asistencias" element={<EstudianteRoute><EstudianteAsistencias /></EstudianteRoute>} />
        <Route path="/estudiante/horario" element={<EstudianteRoute><EstudianteHorario /></EstudianteRoute>} />

        {/* Padres Routes */}
        <Route path="/padres" element={<PadresRoute><PadresDashboard /></PadresRoute>} />
        <Route path="/padres/seguimiento" element={<PadresRoute><PadresSeguimiento /></PadresRoute>} />
        <Route path="/padres/pagos" element={<PadresRoute><PadresPagos /></PadresRoute>} />

        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <style>{`
        .loading-container {
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          padding: var(--spacing-6);
        }
      `}</style>
    </Suspense>
  );
};

export default AppRoutes;