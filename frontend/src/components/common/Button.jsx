/**
 * ============================================
 * BUTTON · Componente de botón accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Estilos centralizados en `base.css` (clases .btn-*).
 * ============================================
 */

import React from 'react';

const Button = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  type = 'button',
  children,
  onClick,
  className = '',
  icon,
  iconPosition = 'left',
  ariaLabel,
  ...props
}) => {
  const variants = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    success: 'btn-success',
    danger: 'btn-danger',
    warning: 'btn-warning',
    outline: 'btn-outline-primary',
    ghost: 'btn-ghost'
  };

  const sizes = {
    sm: 'btn-sm',
    md: '',
    lg: 'btn-lg'
  };

  const classes = [
    'btn',
    variants[variant] || variants.primary,
    sizes[size] || '',
    fullWidth ? 'btn-full' : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <button
      type={type}
      className={classes}
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={ariaLabel || (typeof children === 'string' ? children : undefined)}
      aria-busy={loading}
      {...props}
    >
      {loading ? (
        <>
          <span className="spinner-sm" aria-hidden="true" />
          {children}
        </>
      ) : (
        <>
          {icon && iconPosition === 'left' && (
            <span className="btn-icon" aria-hidden="true">{icon}</span>
          )}
          {children}
          {icon && iconPosition === 'right' && (
            <span className="btn-icon" aria-hidden="true">{icon}</span>
          )}
        </>
      )}
    </button>
  );
};

export default Button;
