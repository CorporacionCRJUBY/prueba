/**
 * ============================================
 * ALERT · Componente de alerta accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Estilos centralizados en `base.css` (clases .alert-*).
 * ============================================
 */

import React from 'react';

const Alert = ({
  type = 'info',
  message,
  title,
  onClose,
  className = ''
}) => {
  const icons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️'
  };

  const roles = {
    success: 'status',
    error: 'alert',
    warning: 'alert',
    info: 'status'
  };

  const icon = icons[type] || icons.info;
  const role = roles[type] || 'status';

  const classes = [
    'alert',
    `alert-${type}`,
    className
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classes}
      role={role}
      aria-live="polite"
    >
      <span className="alert-icon" aria-hidden="true">{icon}</span>
      <div className="alert-body">
        {title && <div className="alert-title">{title}</div>}
        <div className="alert-message">{message}</div>
      </div>
      {onClose && (
        <button
          className="alert-close"
          onClick={onClose}
          aria-label="Cerrar alerta"
        >
          ✕
        </button>
      )}
    </div>
  );
};

export default Alert;
