/**
 * ============================================
 * HEADER - Componente de cabecera accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const Header = ({ onMenuToggle, title, subtitle }) => {
  const { user, logout } = useAuth();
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

  // Obtener la ruta base según el rol del usuario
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
    if (!name) {return 'U';}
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
        <div className={`header-search ${showSearch ? 'active' : ''}`} ref={searchRef}>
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
                    <div key={notif.id} className={`notif-item ${notif.unread ? 'unread' : ''}`}>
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
                onClick={() => { setShowUserMenu(false); navigate('/perfil'); }}
                role="menuitem"
              >
                <span aria-hidden="true">👤</span> Mi Perfil
              </button>
              <div className="dropdown-divider" role="separator"></div>
              <button 
                onClick={handleLogout} 
                className="dropdown-item logout"
                role="menuitem"
              >
                <span aria-hidden="true">🚪</span> Cerrar Sesión
              </button>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .admin-header {
          background: var(--bg-card);
          padding: var(--spacing-3) var(--spacing-6);
          border-bottom: 1px solid var(--border-color);
          display: flex;
          justify-content: space-between;
          align-items: center;
          position: sticky;
          top: 0;
          z-index: 50;
          box-shadow: var(--shadow-sm);
        }
        .admin-header:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .header-left {
          display: flex;
          align-items: center;
          gap: var(--spacing-4);
        }
        .menu-toggle {
          display: none;
          background: none;
          border: none;
          font-size: var(--text-xl);
          cursor: pointer;
          color: var(--text-secondary);
          padding: var(--spacing-2);
          border-radius: var(--radius-md);
          min-height: 44px;
          min-width: 44px;
        }
        .menu-toggle:hover {
          background: var(--gray-100);
          color: var(--text-primary);
        }
        .menu-toggle:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .header-title h1 {
          font-size: var(--text-xl);
          font-weight: var(--font-weight-bold);
          margin: 0;
          color: var(--text-primary);
        }
        .header-title p {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          margin: 2px 0 0;
        }
        .header-right {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
        }
        .header-search {
          position: relative;
        }
        .header-search form {
          display: flex;
          align-items: center;
        }
        .header-search input {
          padding: var(--spacing-2) var(--spacing-3) var(--spacing-2) 38px;
          border: 2px solid var(--border-color);
          border-radius: var(--radius-full);
          font-size: var(--text-sm);
          width: 220px;
          transition: all 0.3s ease;
          background: var(--bg-input);
          color: var(--text-primary);
          min-height: 44px;
        }
        .header-search input:focus {
          outline: none;
          border-color: var(--primary-500);
          box-shadow: 0 0 0 3px var(--primary-100);
          width: 300px;
        }
        .header-search input::placeholder {
          color: var(--text-secondary);
        }
        .search-icon {
          position: absolute;
          left: var(--spacing-3);
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-secondary);
          font-size: var(--text-base);
          z-index: 1;
          pointer-events: none;
        }
        .icon-btn {
          background: none;
          border: none;
          font-size: var(--text-xl);
          color: var(--text-secondary);
          cursor: pointer;
          padding: var(--spacing-2);
          border-radius: 50%;
          min-height: 44px;
          min-width: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        .icon-btn:hover {
          background: var(--gray-100);
          color: var(--text-primary);
        }
        .icon-btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .badge-dot {
          position: absolute;
          top: 2px;
          right: 2px;
          width: 20px;
          height: 20px;
          background: var(--error);
          border-radius: 50%;
          border: 2px solid var(--bg-card);
          color: white;
          font-size: var(--text-xs);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: var(--font-weight-bold);
        }
        .notifications {
          position: relative;
        }
        .notifications-dropdown {
          position: absolute;
          top: 48px;
          right: 0;
          width: 320px;
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-lg);
          border: 1px solid var(--border-color);
          z-index: 100;
          overflow: hidden;
        }
        .notif-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-3) var(--spacing-4);
          border-bottom: 1px solid var(--border-color);
        }
        .notif-header h4 {
          margin: 0;
          font-size: var(--text-base);
          font-weight: var(--font-weight-semibold);
          color: var(--text-primary);
        }
        .mark-read {
          background: none;
          border: none;
          color: var(--primary-500);
          font-size: var(--text-sm);
          cursor: pointer;
          padding: var(--spacing-1) var(--spacing-2);
          border-radius: var(--radius-sm);
        }
        .mark-read:hover {
          text-decoration: underline;
        }
        .mark-read:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .notif-list {
          max-height: 300px;
          overflow-y: auto;
        }
        .notif-item {
          display: flex;
          gap: var(--spacing-3);
          padding: var(--spacing-3) var(--spacing-4);
          border-bottom: 1px solid var(--border-color);
        }
        .notif-item:hover {
          background: var(--gray-50);
        }
        .notif-item.unread {
          background: var(--primary-50);
        }
        .notif-dot {
          width: 8px;
          height: 8px;
          background: var(--primary-500);
          border-radius: 50%;
          flex-shrink: 0;
          margin-top: 4px;
        }
        .notif-item:not(.unread) .notif-dot {
          background: transparent;
        }
        .notif-content p {
          margin: 0;
          font-size: var(--text-sm);
          color: var(--text-primary);
        }
        .notif-content span {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .notif-empty {
          padding: var(--spacing-6);
          text-align: center;
          color: var(--text-secondary);
        }
        .user-menu {
          position: relative;
        }
        .user-btn {
          display: flex;
          align-items: center;
          gap: var(--spacing-2);
          background: none;
          border: none;
          cursor: pointer;
          padding: var(--spacing-1) var(--spacing-2) var(--spacing-1) var(--spacing-1);
          border-radius: var(--radius-full);
          min-height: 44px;
          transition: all 0.3s ease;
          border: 2px solid transparent;
        }
        .user-btn:hover {
          background: var(--gray-100);
          border-color: var(--border-color);
        }
        .user-btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .avatar {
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
        .user-info {
          display: flex;
          flex-direction: column;
          line-height: 1.3;
          text-align: left;
        }
        .user-info .name {
          font-size: var(--text-sm);
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
        }
        .user-info .role {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .dropdown-arrow {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .user-dropdown {
          position: absolute;
          top: 48px;
          right: 0;
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-lg);
          padding: var(--spacing-2) 0;
          min-width: 240px;
          z-index: 100;
          border: 1px solid var(--border-color);
        }
        .dropdown-header {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
          padding: var(--spacing-2) var(--spacing-4);
        }
        .dropdown-avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: var(--primary-500);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: var(--font-weight-bold);
          font-size: var(--text-base);
          flex-shrink: 0;
        }
        .dropdown-user-info {
          display: flex;
          flex-direction: column;
        }
        .dropdown-user-info strong {
          font-size: var(--text-sm);
          color: var(--text-primary);
        }
        .dropdown-user-info span {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .dropdown-divider {
          height: 1px;
          background: var(--border-color);
          margin: var(--spacing-2) 0;
        }
        .dropdown-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-2);
          padding: var(--spacing-2) var(--spacing-4);
          background: none;
          border: none;
          width: 100%;
          text-align: left;
          cursor: pointer;
          font-size: var(--text-sm);
          color: var(--text-primary);
          min-height: 44px;
          transition: all 0.2s ease;
        }
        .dropdown-item:hover {
          background: var(--gray-50);
        }
        .dropdown-item:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .dropdown-item.logout {
          color: var(--error);
        }
        .dropdown-item.logout:hover {
          background: var(--error-light);
        }
        @media (max-width: 768px) {
          .admin-header {
            padding: var(--spacing-2) var(--spacing-4);
          }
          .menu-toggle {
            display: block;
          }
          .header-search input {
            width: 150px;
          }
          .header-search input:focus {
            width: 180px;
          }
          .user-info {
            display: none;
          }
          .dropdown-arrow {
            display: none;
          }
        }
        @media (max-width: 480px) {
          .header-search {
            display: none;
          }
          .header-search.active {
            display: block;
            position: absolute;
            top: 60px;
            left: var(--spacing-4);
            right: var(--spacing-4);
            z-index: 60;
          }
          .header-search.active input {
            width: 100%;
          }
          .notifications-dropdown {
            width: 280px;
            right: -16px;
          }
          .user-dropdown {
            width: 200px;
            right: -16px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .header-search input {
            transition: none;
          }
        }
      `}</style>
    </header>
  );
};

export default Header;