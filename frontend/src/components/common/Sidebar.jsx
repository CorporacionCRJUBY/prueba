/**
 * ============================================
 * SIDEBAR · Barra lateral de navegación accesible
 * ============================================
 * New Direction Academy — Multi-language support
 * Cumple con WCAG 2.1 AA y Sección 508
 * ============================================
 */

import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useI18n } from '../../i18n/I18nContext';

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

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

    const adminRoles = ['SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA'];
    if (adminRoles.includes(rol)) {
      const items = [
        { path: `${base}`, label: t('nav.dashboard'), icon: '📊' },
        { path: `${base}/estudiantes`, label: t('nav.estudiantes'), icon: '👨‍🎓' },
        { path: `${base}/docentes`, label: t('nav.docentes'), icon: '👨‍🏫' },
        { path: `${base}/cursos`, label: t('nav.cursos'), icon: '📚' },
        { path: `${base}/horario`, label: t('nav.horario'), icon: '🗓️' },
        { path: `${base}/evaluaciones`, label: t('nav.evaluaciones'), icon: '📝' },
        { path: `${base}/asistencias`, label: t('nav.asistencias'), icon: '📋' },
        { path: `${base}/pensiones`, label: t('nav.pensiones'), icon: '💰' },
        { path: `${base}/pagos`, label: t('nav.pagos'), icon: '💵' },
        { path: `${base}/sucursales`, label: t('nav.sucursales'), icon: '🏫' },
        { path: `${base}/buscador-tutores`, label: t('nav.buscadorTutores'), icon: '🔍' },
        { path: `${base}/reportes`, label: t('nav.reportes'), icon: '📈' },
      ];
      if (rol === 'SUPER_ADMIN') {
        items.push({ path: `${base}/usuarios`, label: t('nav.usuarios'), icon: '🔐' });
      }
      return items;
    }

    if (rol === 'DOCENTE') {
      return [
        { path: `${base}`, label: t('nav.dashboard'), icon: '📊' },
        { path: `${base}/cursos`, label: t('nav.misCursos'), icon: '📚' },
        { path: `${base}/horario`, label: t('nav.horario'), icon: '🗓️' },
        { path: `${base}/evaluaciones`, label: t('nav.evaluaciones'), icon: '📝' },
        { path: `${base}/asistencias`, label: t('nav.asistencias'), icon: '✅' },
      ];
    }

    if (rol === 'ESTUDIANTE') {
      return [
        { path: `${base}`, label: t('nav.dashboard'), icon: '📊' },
        { path: `${base}/notas`, label: t('nav.misNotas'), icon: '📝' },
        { path: `${base}/asistencias`, label: t('nav.asistencias'), icon: '✅' },
        { path: `${base}/horario`, label: t('nav.horario'), icon: '🗓️' },
      ];
    }

    if (rol === 'PADRE') {
      return [
        { path: `${base}`, label: t('nav.dashboard'), icon: '📊' },
        { path: `${base}/seguimiento`, label: t('nav.seguimiento'), icon: '📈' },
        { path: `${base}/pagos`, label: t('nav.pagos'), icon: '💵' },
      ];
    }

    return [{ path: '/admin', label: t('nav.dashboard'), icon: '📊' }];
  };

  const navItems = getNavItems();

  const getInitials = (name) => {
    if (!name) { return 'U'; }
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'active' : ''}`.trim()}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`sidebar ${isOpen ? 'open' : ''}`.trim()}
        role="navigation"
        aria-label={t('nav.principal')}
      >
        <div className="sidebar-brand">
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="Logotipo New Direction Academy"
            className="sidebar-logo-img"
          />
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section" aria-hidden="true">{t('nav.principal')}</div>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`.trim()}
              onClick={onClose}
              aria-current={({ isActive }) => isActive ? 'page' : undefined}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}

          <div className="nav-section nav-section-account" aria-hidden="true">{t('nav.cuenta')}</div>
          <NavLink
            to={`${(() => {
              const rol = user?.rol;
              switch (rol) {
                case 'DOCENTE': return '/docente';
                case 'ESTUDIANTE': return '/estudiante';
                case 'PADRE': return '/padres';
                default: return '/admin';
              }
            })()}/perfil`}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`.trim()}
            onClick={onClose}
            aria-current={({ isActive }) => isActive ? 'page' : undefined}
          >
            <span className="nav-icon" aria-hidden="true">👤</span>
            <span className="nav-label">{t('common.profile')}</span>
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
              aria-label={t('common.logout')}
            >
              🚪
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
