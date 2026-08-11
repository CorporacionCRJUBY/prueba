/**
 * ============================================
 * SPINNER · Componente de carga accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Estilos centralizados en `base.css` (clases .spinner-*).
 * ============================================
 */

import React from 'react';

const Spinner = ({
  size = 'md',
  color = 'primary',
  className = '',
  label = 'Cargando...'
}) => {
  const sizeClasses = {
    sm: 'spinner-sm',
    md: '',
    lg: 'spinner-lg',
    xl: 'spinner-xl'
  };

  const colorClasses = {
    primary: 'spinner-primary',
    white: 'spinner-white',
    gray: 'spinner-gray',
    success: 'spinner-success',
    danger: 'spinner-danger',
    warning: 'spinner-warning'
  };

  const classes = [
    'spinner',
    sizeClasses[size] || '',
    colorClasses[color] || '',
    className
  ].filter(Boolean).join(' ');

  return (
    <div
      className={`spinner-container ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      <div className={classes} aria-hidden="true" />
      {label && <span className="spinner-label">{label}</span>}
    </div>
  );
};

export default Spinner;
