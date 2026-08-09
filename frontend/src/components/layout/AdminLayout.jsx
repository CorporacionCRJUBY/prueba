/**
 * ============================================
 * ADMIN LAYOUT - Layout del panel de administración
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 * 
 * Brand: ACADEMIX - Academic Administration Program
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
      if (mobile) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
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
      // Admin routes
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
      // Docente routes
      '/docente': { title: 'Mi Dashboard', subtitle: 'Panel del docente' },
      '/docente/cursos': { title: 'Mis Cursos', subtitle: 'Cursos asignados' },
      '/docente/evaluaciones': { title: 'Evaluaciones', subtitle: 'Gestión de evaluaciones' },
      '/docente/asistencias': { title: 'Asistencias', subtitle: 'Registro de asistencia' },
      // Estudiante routes
      '/estudiante': { title: 'Mi Dashboard', subtitle: 'Panel del estudiante' },
      '/estudiante/notas': { title: 'Mis Notas', subtitle: 'Calificaciones y rendimiento' },
      '/estudiante/asistencias': { title: 'Mis Asistencias', subtitle: 'Historial de asistencia' },
      '/estudiante/horario': { title: 'Mi Horario', subtitle: 'Horario de clases' },
      // Padre routes
      '/padres': { title: 'Dashboard', subtitle: 'Panel familiar' },
      '/padres/seguimiento': { title: 'Seguimiento', subtitle: 'Seguimiento académico' },
      '/padres/pagos': { title: 'Pagos', subtitle: 'Estado de pagos' },
      // Perfil (universal)
      '/perfil': { title: 'Mi Perfil', subtitle: 'Información personal y configuración' },
    };

    if (routes[path]) {return routes[path];}
    
    const dynamicMatch = Object.keys(routes).find(route => {
      if (!route.includes(':')) {return false;}
      const pattern = route.replace(/:[^/]+/g, '[^/]+');
      return new RegExp(`^${pattern}$`).test(path);
    });
    
    if (dynamicMatch) {return routes[dynamicMatch];}

    return { title: 'Dashboard', subtitle: 'Bienvenido al sistema' };
  };

  const { title, subtitle } = getPageInfo();

  return (
    <div className="admin-layout">
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)}
      />
      
      <div className={`admin-main ${sidebarOpen && !isMobile ? 'sidebar-open' : ''}`}>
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
          className="sidebar-overlay"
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

      <style>{`
        .admin-layout {
          display: flex;
          min-height: 100vh;
          background: var(--bg-page);
        }
        .admin-main {
          flex: 1;
          margin-left: 270px;
          transition: margin-left 0.3s ease;
          min-width: 0;
          display: flex;
          flex-direction: column;
        }
        .admin-main.sidebar-open {
          margin-left: 270px;
        }
        .admin-content {
          flex: 1;
          padding: var(--spacing-6) var(--spacing-8);
          max-width: 1400px;
          margin: 0 auto;
          width: 100%;
        }
        .admin-content:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .sidebar-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          z-index: 40;
          animation: fadeIn 0.3s ease;
        }
        .sidebar-overlay:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .admin-main {
            transition: none;
          }
          .sidebar-overlay {
            animation: none;
          }
        }
        @media (max-width: 768px) {
          .admin-main {
            margin-left: 0;
          }
          .admin-main.sidebar-open {
            margin-left: 0;
          }
          .admin-content {
            padding: var(--spacing-4);
          }
        }
        @media (prefers-contrast: high) {
          .sidebar-overlay {
            background: rgba(0, 0, 0, 0.8);
          }
        }
      `}</style>
    </div>
  );
};

export default AdminLayout;