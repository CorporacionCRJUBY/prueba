/**
 * ============================================
 * APP - Componente principal de la aplicación
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 * 
 * Punto de entrada principal de la aplicación
 * ============================================
 */

import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';

// Pages - Auth
import Login from './pages/Login';

// Pages - Admin
import AdminDashboard from './pages/Admin/Dashboard';
import AdminEstudiantes from './pages/Admin/Estudiantes';
import AdminDocentes from './pages/Admin/Docentes';
import AdminCursos from './pages/Admin/Cursos';
import AdminEvaluaciones from './pages/Admin/Evaluaciones';
import AdminAsistencias from './pages/Admin/Asistencias';
import AdminPensiones from './pages/Admin/Pensiones';
import AdminPagos from './pages/Admin/Pagos';
import AdminUsuarios from './pages/Admin/Usuarios';
import AdminHorarioGeneral from './pages/Admin/HorarioGeneral';
import AdminSucursales from './pages/Admin/Sucursales';
import AdminBuscadorTutores from './pages/Admin/BuscadorTutores';
import AdminReportes from './pages/Admin/Reportes';
import ExpedienteEstudiante from './components/features/estudiantes/ExpedienteEstudiante';
import EstudianteFormPage from './components/features/estudiantes/EstudianteFormPage';
import DocenteDetail from './components/features/docentes/DocenteDetail';
import MiPerfil from './pages/common/MiPerfil';

// Pages - Docente
import DocenteDashboard from './pages/Docente/Dashboard';
import DocenteCursos from './pages/Docente/Cursos';
import DocenteEvaluaciones from './pages/Docente/Evaluaciones';
import DocenteAsistencias from './pages/Docente/Asistencias';
import DocenteHorario from './pages/Docente/Horario';

// Pages - Estudiante
import EstudianteDashboard from './pages/Estudiante/Dashboard';
import EstudianteNotas from './pages/Estudiante/Notas';
import EstudianteAsistencias from './pages/Estudiante/Asistencias';
import EstudianteHorario from './pages/Estudiante/Horario';

// Pages - Padres
import PadresDashboard from './pages/Padres/Dashboard';
import PadresSeguimiento from './pages/Padres/Seguimiento';
import PadresPagos from './pages/Padres/Pagos';

// Layouts
import AdminLayout from './components/layout/AdminLayout';
import AuthLayout from './components/layout/AuthLayout';

// (Los estilos se cargan centralizadamente desde src/index.css)

// ============================================================
// COMPONENTES DE PROTECCIÓN DE RUTAS
// ============================================================

/**
 * ProtectedRoute - Componente para proteger rutas
 * Verifica autenticación y roles permitidos
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div 
        className="loading-screen" 
        role="status" 
        aria-live="polite"
      >
        <div className="spinner" aria-hidden="true"></div>
        <p>Cargando...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.rol)) {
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
 * RequireRole - Componente para restringir rutas por rol
 */
const RequireRole = ({ roles, children }) => {
  const { user } = useAuth();
  if (!roles.includes(user?.rol)) {
    return <Navigate to="/admin" replace />;
  }
  return children;
};

// ============================================================
// ROUTES CONFIGURATION
// ============================================================

// Admin Routes
const AdminRoutes = () => (
  <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA']}>
    <AdminLayout>
      <Routes>
        <Route path="/" element={<AdminDashboard />} />
        <Route path="/estudiantes" element={<AdminEstudiantes />} />
        <Route path="/estudiantes/nuevo" element={<EstudianteFormPage />} />
        <Route path="/estudiantes/:id/editar" element={<EstudianteFormPage />} />
        <Route path="/estudiantes/:id/expediente" element={<ExpedienteEstudiante />} />
        <Route path="/docentes" element={<AdminDocentes />} />
        <Route path="/docentes/:id" element={<DocenteDetail />} />
        <Route path="/cursos" element={<AdminCursos />} />
        <Route path="/evaluaciones" element={<AdminEvaluaciones />} />
        <Route path="/asistencias" element={<AdminAsistencias />} />
        <Route path="/pensiones" element={<AdminPensiones />} />
        <Route path="/pagos" element={<AdminPagos />} />
        <Route path="/horario" element={<AdminHorarioGeneral />} />
        <Route path="/sucursales" element={<AdminSucursales />} />
        <Route path="/buscador-tutores" element={<AdminBuscadorTutores />} />
        <Route path="/reportes" element={<AdminReportes />} />
        <Route
          path="/usuarios"
          element={
            <RequireRole roles={['SUPER_ADMIN']}>
              <AdminUsuarios />
            </RequireRole>
          }
        />
        <Route path="/perfil" element={<MiPerfil />} />
      </Routes>
    </AdminLayout>
  </ProtectedRoute>
);

// Docente Routes
const DocenteRoutes = () => (
  <ProtectedRoute allowedRoles={['DOCENTE']}>
    <AdminLayout>
      <Routes>
        <Route path="/" element={<DocenteDashboard />} />
        <Route path="/cursos" element={<DocenteCursos />} />
        <Route path="/evaluaciones" element={<DocenteEvaluaciones />} />
        <Route path="/asistencias" element={<DocenteAsistencias />} />
        <Route path="/horario" element={<DocenteHorario />} />
        <Route path="/perfil" element={<MiPerfil />} />
      </Routes>
    </AdminLayout>
  </ProtectedRoute>
);

// Estudiante Routes
const EstudianteRoutes = () => (
  <ProtectedRoute allowedRoles={['ESTUDIANTE']}>
    <AdminLayout>
      <Routes>
        <Route path="/" element={<EstudianteDashboard />} />
        <Route path="/notas" element={<EstudianteNotas />} />
        <Route path="/asistencias" element={<EstudianteAsistencias />} />
        <Route path="/horario" element={<EstudianteHorario />} />
        <Route path="/perfil" element={<MiPerfil />} />
      </Routes>
    </AdminLayout>
  </ProtectedRoute>
);

// Padres Routes
const PadresRoutes = () => (
  <ProtectedRoute allowedRoles={['PADRE']}>
    <AdminLayout>
      <Routes>
        <Route path="/" element={<PadresDashboard />} />
        <Route path="/seguimiento" element={<PadresSeguimiento />} />
        <Route path="/pagos" element={<PadresPagos />} />
        <Route path="/perfil" element={<MiPerfil />} />
      </Routes>
    </AdminLayout>
  </ProtectedRoute>
);

// ============================================================
// APP COMPONENT
// ============================================================

function App() {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div 
        className="loading-screen" 
        role="status" 
        aria-live="polite"
      >
        <div className="spinner" aria-hidden="true"></div>
        <p>Cargando aplicación...</p>
      </div>
    );
  }

  return (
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
      
      {/* Admin Routes */}
      <Route path="/admin/*" element={<AdminRoutes />} />
      
      {/* Docente Routes */}
      <Route path="/docente/*" element={<DocenteRoutes />} />
      
      {/* Estudiante Routes */}
      <Route path="/estudiante/*" element={<EstudianteRoutes />} />
      
      {/* Padres Routes */}
      <Route path="/padres/*" element={<PadresRoutes />} />
      
      {/* Root Redirect */}
      <Route 
        path="/" 
        element={
          isAuthenticated ? (
            (() => {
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
            })()
          ) : (
            <Navigate to="/login" replace />
          )
        } 
      />
      
      {/* 404 - Not Found */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;