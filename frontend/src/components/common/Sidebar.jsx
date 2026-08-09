/**
 * ============================================
 * SIDEBAR - Componente de barra lateral accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Items de navegación según el rol
  const getNavItems = () => {
    const rol = user?.rol;
    const base = (() => {
      switch (rol) {
        case 'DOCENTE': return '/docente';
        case 'ESTUDIANTE': return '/estudiante';
        case 'PADRE': return '/padres';
        default: return '/admin';
      }
    })();

    // Admin y roles administrativos
    const adminRoles = ['SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA'];
    if (adminRoles.includes(rol)) {
      return [
        { path: `${base}`, label: 'Dashboard', icon: '📊' },
        { path: `${base}/estudiantes`, label: 'Estudiantes', icon: '👨‍🎓' },
        { path: `${base}/docentes`, label: 'Docentes', icon: '👨‍🏫' },
        { path: `${base}/cursos`, label: 'Cursos', icon: '📚' },
        { path: `${base}/evaluaciones`, label: 'Evaluaciones', icon: '📝' },
        { path: `${base}/asistencias`, label: 'Asistencias', icon: '📋' },
        { path: `${base}/pensiones`, label: 'Pensiones', icon: '💰' },
        { path: `${base}/pagos`, label: 'Pagos', icon: '💵' },
        ...(rol === 'SUPER_ADMIN'
          ? [{ path: `${base}/usuarios`, label: 'Usuarios', icon: '🔐' }]
          : []),
      ];
    }

    // Docente
    if (rol === 'DOCENTE') {
      return [
        { path: `${base}`, label: 'Dashboard', icon: '📊' },
        { path: `${base}/cursos`, label: 'Mis Cursos', icon: '📚' },
        { path: `${base}/evaluaciones`, label: 'Evaluaciones', icon: '📝' },
        { path: `${base}/asistencias`, label: 'Asistencias', icon: '✅' },
      ];
    }

    // Estudiante
    if (rol === 'ESTUDIANTE') {
      return [
        { path: `${base}`, label: 'Dashboard', icon: '📊' },
        { path: `${base}/notas`, label: 'Mis Notas', icon: '📝' },
        { path: `${base}/asistencias`, label: 'Asistencias', icon: '✅' },
        { path: `${base}/horario`, label: 'Horario', icon: '🗓️' },
      ];
    }

    // Padre
    if (rol === 'PADRE') {
      return [
        { path: `${base}`, label: 'Dashboard', icon: '📊' },
        { path: `${base}/seguimiento`, label: 'Seguimiento', icon: '📈' },
        { path: `${base}/pagos`, label: 'Pagos', icon: '💵' },
      ];
    }

    // Fallback
    return [{ path: '/admin', label: 'Dashboard', icon: '📊' }];
  };

  const navItems = getNavItems();

  const getInitials = (name) => {
    if (!name) {return 'U';}
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <>
      <div 
        className={`sidebar-overlay ${isOpen ? 'active' : ''}`} 
        onClick={onClose}
        aria-hidden="true"
      />
      <aside 
        className={`sidebar ${isOpen ? 'open' : ''}`}
        role="navigation"
        aria-label="Menú principal"
      >
        <div className="sidebar-brand" style={{ justifyContent: 'center' }}>
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Logotipo ACADEMIX" style={{ maxWidth: '150px', borderRadius: '8px' }} />
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section" aria-hidden="true">Principal</div>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={onClose}
              aria-current={({ isActive }) => isActive ? 'page' : undefined}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}

          {/* Mi Perfil — visible para todos los roles */}
          <div className="nav-section" aria-hidden="true" style={{ marginTop: '16px' }}>Cuenta</div>
          <NavLink
            to="/perfil"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={onClose}
            aria-current={({ isActive }) => isActive ? 'page' : undefined}
          >
            <span className="nav-icon" aria-hidden="true">👤</span>
            <span className="nav-label">Mi Perfil</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar" aria-hidden="true">
              {getInitials(user?.nombres || user?.username)}
            </div>
            <div className="user-details">
              <div className="user-name">{user?.nombres || user?.username}</div>
              <div className="user-role">{user?.rol || 'Usuario'}</div>
            </div>
            <button 
              className="logout-btn" 
              onClick={handleLogout} 
              aria-label="Cerrar Sesión"
            >
              🚪
            </button>
          </div>
        </div>
      </aside>

      <style>{`
        .sidebar {
          width: 270px;
          background: var(--bg-card);
          border-right: 1px solid var(--border-color);
          display: flex;
          flex-direction: column;
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;
          z-index: 45;
          transition: transform 0.3s ease;
        }
        .sidebar-brand {
          padding: var(--spacing-4) var(--spacing-3);
          border-bottom: 1px solid var(--border-color);
          display: flex;
          align-items: center;
          gap: var(--spacing-2);
        }
        .sidebar-nav {
          flex: 1;
          overflow-y: auto;
          padding: var(--spacing-3) var(--spacing-2);
        }
        .nav-section {
          font-size: var(--text-xs);
          text-transform: uppercase;
          color: var(--text-secondary);
          padding: var(--spacing-2) var(--spacing-3);
          font-weight: var(--font-weight-semibold);
          letter-spacing: 0.05em;
        }
        .nav-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
          padding: var(--spacing-2) var(--spacing-3);
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          text-decoration: none;
          font-size: var(--text-sm);
          font-weight: var(--font-weight-medium);
          transition: all 0.2s ease;
          min-height: 44px;
        }
        .nav-item:hover {
          background: var(--gray-100);
          color: var(--text-primary);
        }
        .nav-item.active {
          background: var(--primary-500);
          color: white;
        }
        .nav-item.active:hover {
          background: var(--primary-600);
        }
        .nav-item:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .nav-icon {
          font-size: var(--text-lg);
          flex-shrink: 0;
        }
        .sidebar-footer {
          border-top: 1px solid var(--border-color);
          padding: var(--spacing-3);
        }
        .user-info {
          display: flex;
          align-items: center;
          gap: var(--spacing-2);
        }
        .user-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: var(--primary-500);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: var(--font-weight-bold);
          font-size: var(--text-sm);
          flex-shrink: 0;
        }
        .user-details {
          flex: 1;
          min-width: 0;
        }
        .user-name {
          font-size: var(--text-sm);
          font-weight: var(--font-weight-semibold);
          color: var(--text-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .user-role {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .logout-btn {
          background: none;
          border: none;
          font-size: var(--text-xl);
          cursor: pointer;
          padding: var(--spacing-2);
          border-radius: var(--radius-md);
          min-height: 44px;
          min-width: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .logout-btn:hover {
          background: var(--error-light);
        }
        .logout-btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .sidebar-overlay {
          display: none;
        }
        @media (max-width: 768px) {
          .sidebar {
            transform: translateX(-100%);
          }
          .sidebar.open {
            transform: translateX(0);
          }
          .sidebar-overlay.active {
            display: block;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.5);
            z-index: 40;
            animation: fadeIn 0.3s ease;
          }
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .sidebar {
            transition: none;
          }
        }
      `}</style>
    </>
  );
};

export default Sidebar;
