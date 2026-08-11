/**
 * ============================================
 * HEADER · Cabecera de la aplicación accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Estilos centralizados en `components/Header.css`.
 * ============================================
 */

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useI18n } from '../../i18n/I18nContext';

const Header = ({ onMenuToggle, title, subtitle }) => {
  const { user, logout } = useAuth();
  const { lang, toggleLang, t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target) && !showSearch) {
        setShowSearch(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSearch]);

  useEffect(() => {
    setShowUserMenu(false);
    setShowNotifications(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  const getBaseRoute = () => {
    const rol = user?.rol;
    switch (rol) {
      case 'DOCENTE': return '/docente';
      case 'ESTUDIANTE': return '/estudiante';
      case 'PADRE': return '/padres';
      default: return '/admin';
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      const base = getBaseRoute();
      const adminRoles = ['SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA'];
      if (adminRoles.includes(user?.rol)) {
        navigate(`${base}/estudiantes?search=${encodeURIComponent(searchTerm)}`);
      }
      setSearchTerm('');
      setShowSearch(false);
    }
  };

  const getInitials = (name) => {
    if (!name) { return 'U'; }
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const notifications = [
    { id: 1, text: 'Nuevo estudiante registrado', time: 'Hace 5 min', unread: true },
    { id: 2, text: 'Pago pendiente por vencer', time: 'Hace 1 hora', unread: true },
    { id: 3, text: 'Evaluaciones por calificar', time: 'Hace 3 horas', unread: false },
  ];

  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <header className="admin-header" role="banner">
      <div className="header-left">
        <button
          className="menu-toggle"
          onClick={onMenuToggle}
          aria-label="Abrir menú de navegación"
          aria-expanded="false"
        >
          ☰
        </button>
        <div className="header-title">
          <h1>{title || 'Dashboard'}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>

      <div className="header-right">
        <div className={`header-search ${showSearch ? 'active' : ''}`.trim()} ref={searchRef}>
          <form onSubmit={handleSearch} role="search">
            <span className="search-icon" aria-hidden="true">🔍</span>
            <input
              type="text"
              placeholder="Buscar estudiantes, docentes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onFocus={() => setShowSearch(true)}
              aria-label="Buscar en el sistema"
            />
          </form>
        </div>

        <div className="lang-toggle-wrapper">
          <button
            className="lang-toggle-btn"
            onClick={toggleLang}
            aria-label={lang === 'es' ? 'Switch to English' : 'Cambiar a Español'}
            title={lang === 'es' ? 'Switch to English (USA)' : 'Cambiar a Español (Latino)'}
          >
            <span className="lang-flag" aria-hidden="true">{lang === 'es' ? '🇺🇸' : '🇪🇸'}</span>
            <span className="lang-code">{lang === 'es' ? 'EN' : 'ES'}</span>
          </button>
        </div>

        <div className="notifications" ref={notifRef}>
          <button
            className="icon-btn"
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label={`Notificaciones${unreadCount > 0 ? `, ${unreadCount} sin leer` : ''}`}
            aria-expanded={showNotifications}
          >
            🔔
          </button>
          {unreadCount > 0 && (
            <span className="badge-dot" aria-label={`${unreadCount} notificaciones sin leer`}>
              {unreadCount}
            </span>
          )}

          {showNotifications && (
            <div className="notifications-dropdown" role="dialog" aria-label="Notificaciones">
              <div className="notif-header">
                <h4>Notificaciones</h4>
                <button className="mark-read" aria-label="Marcar todas como leídas">
                  Marcar todas
                </button>
              </div>
              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div className="notif-empty">No hay notificaciones</div>
                ) : (
                  notifications.map(notif => (
                    <div key={notif.id} className={`notif-item ${notif.unread ? 'unread' : ''}`.trim()}>
                      <div className="notif-dot" aria-hidden="true"></div>
                      <div className="notif-content">
                        <p>{notif.text}</p>
                        <span>{notif.time}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="user-menu" ref={menuRef}>
          <button
            className="user-btn"
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-label="Menú de usuario"
            aria-expanded={showUserMenu}
          >
            <span className="avatar" aria-hidden="true">
              {getInitials(user?.nombres || user?.username)}
            </span>
            <span className="user-info">
              <span className="name">{user?.nombres || user?.username || 'Usuario'}</span>
              <span className="role">{user?.rol || 'Sin rol'}</span>
            </span>
            <span className="dropdown-arrow" aria-hidden="true">▼</span>
          </button>

          {showUserMenu && (
            <div className="user-dropdown" role="menu" aria-label="Menú de usuario">
              <div className="dropdown-header">
                <div className="dropdown-avatar" aria-hidden="true">
                  {getInitials(user?.nombres || user?.username)}
                </div>
                <div className="dropdown-user-info">
                  <strong>{user?.nombres} {user?.apellidos || ''}</strong>
                  <span>{user?.email || ''}</span>
                </div>
              </div>
              <div className="dropdown-divider" role="separator"></div>
              <button
                className="dropdown-item"
                onClick={() => {
                  setShowUserMenu(false);
                  const rol = user?.rol;
                  const base = (() => {
                    switch (rol) {
                      case 'DOCENTE': return '/docente';
                      case 'ESTUDIANTE': return '/estudiante';
                      case 'PADRE': return '/padres';
                      default: return '/admin';
                    }
                  })();
                  navigate(`${base}/perfil`);
                }}
                role="menuitem"
              >
                <span aria-hidden="true">👤</span> {t('common.profile')}
              </button>
              <div className="dropdown-divider" role="separator"></div>
              <button
                onClick={handleLogout}
                className="dropdown-item logout"
                role="menuitem"
              >
                <span aria-hidden="true">🚪</span> {t('common.logout')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
