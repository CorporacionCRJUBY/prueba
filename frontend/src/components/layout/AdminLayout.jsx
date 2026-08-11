/**
 * ============================================
 * ADMIN LAYOUT · Layout del panel de administración
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Brand: ACADEMIX — Academic Administration Program
 * Estilos centralizados en `layouts/AdminLayout.css`.
 * ============================================
 */

import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Header from '../common/Header';
import Sidebar from '../common/Sidebar';
import Footer from '../common/Footer';

const AdminLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      setSidebarOpen(!mobile);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [location.pathname, isMobile]);

  const getPageInfo = () => {
    const path = location.pathname;

    const routes = {
      '/admin': { title: 'Dashboard', subtitle: 'Panel de administración general' },
      '/admin/estudiantes': { title: 'Estudiantes', subtitle: 'Gestión de estudiantes' },
      '/admin/estudiantes/nuevo': { title: 'Nuevo Estudiante', subtitle: 'Registrar un nuevo estudiante' },
      '/admin/estudiantes/:id': { title: 'Detalle del Estudiante', subtitle: 'Información completa del estudiante' },
      '/admin/estudiantes/:id/editar': { title: 'Editar Estudiante', subtitle: 'Actualizar datos del estudiante' },
      '/admin/estudiantes/:id/expediente': { title: 'Expediente', subtitle: 'Historial académico y personal' },
      '/admin/docentes': { title: 'Docentes', subtitle: 'Lista de docentes y asignación a cursos' },
      '/admin/docentes/:id': { title: 'Detalle del Docente', subtitle: 'Información completa del docente' },
      '/admin/cursos': { title: 'Cursos', subtitle: 'Gestión de cursos y asignaturas' },
      '/admin/evaluaciones': { title: 'Evaluaciones', subtitle: 'Gestión de evaluaciones' },
      '/admin/asistencias': { title: 'Asistencias', subtitle: 'Planilla de asistencia por grupo e historial' },
      '/admin/pensiones': { title: 'Pensiones', subtitle: 'Gestión de pensiones' },
      '/admin/pagos': { title: 'Pagos', subtitle: 'Registro de pagos' },
      '/admin/usuarios': { title: 'Usuarios', subtitle: 'Gestión de usuarios del sistema' },
      '/docente': { title: 'Mi Dashboard', subtitle: 'Panel del docente' },
      '/docente/cursos': { title: 'Mis Cursos', subtitle: 'Cursos asignados' },
      '/docente/evaluaciones': { title: 'Evaluaciones', subtitle: 'Gestión de evaluaciones' },
      '/docente/asistencias': { title: 'Asistencias', subtitle: 'Registro de asistencia' },
      '/estudiante': { title: 'Mi Dashboard', subtitle: 'Panel del estudiante' },
      '/estudiante/notas': { title: 'Mis Notas', subtitle: 'Calificaciones y rendimiento' },
      '/estudiante/asistencias': { title: 'Mis Asistencias', subtitle: 'Historial de asistencia' },
      '/estudiante/horario': { title: 'Mi Horario', subtitle: 'Horario de clases' },
      '/padres': { title: 'Dashboard', subtitle: 'Panel familiar' },
      '/padres/seguimiento': { title: 'Seguimiento', subtitle: 'Seguimiento académico' },
      '/padres/pagos': { title: 'Pagos', subtitle: 'Estado de pagos' },
      '/perfil': { title: 'Mi Perfil', subtitle: 'Información personal y configuración' },
    };

    if (routes[path]) { return routes[path]; }

    const dynamicMatch = Object.keys(routes).find(route => {
      if (!route.includes(':')) { return false; }
      const pattern = route.replace(/:[^/]+/g, '[^/]+');
      return new RegExp(`^${pattern}$`).test(path);
    });

    if (dynamicMatch) { return routes[dynamicMatch]; }

    return { title: 'Dashboard', subtitle: 'Bienvenido al sistema' };
  };

  const { title, subtitle } = getPageInfo();

  return (
    <div className="admin-layout">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="admin-main">
        <Header
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
          title={title}
          subtitle={subtitle}
        />

        <main className="admin-content" id="main-content" role="main">
          {children}
        </main>

        <Footer />
      </div>

      {isMobile && sidebarOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          role="button"
          aria-label="Cerrar menú"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              setSidebarOpen(false);
            }
          }}
        />
      )}
    </div>
  );
};

export default AdminLayout;
