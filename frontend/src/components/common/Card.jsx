/**
 * ============================================
 * CARD · Componente de tarjeta accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Estilos centralizados en `base.css` (clases .card-*).
 * ============================================
 */

import React from 'react';

const Card = ({
  title,
  subtitle,
  children,
  footer,
  className = '',
  headerActions,
  variant = 'default',
  as = 'section',
  ...props
}) => {
  const variants = {
    default: '',
    bordered: 'card-bordered',
    elevated: 'card-elevated',
    glass: 'card-glass'
  };

  const Component = as;

  const classes = [
    'card',
    variants[variant] || '',
    className
  ].filter(Boolean).join(' ');

  return (
    <Component className={classes} {...props}>
      {(title || subtitle || headerActions) && (
        <div className="card-header">
          <div>
            {title && <div className="card-title">{title}</div>}
            {subtitle && <div className="card-subtitle">{subtitle}</div>}
          </div>
          {headerActions && (
            <div className="card-actions">{headerActions}</div>
          )}
        </div>
      )}
      <div className="card-body">{children}</div>
      {footer && <div className="card-footer">{footer}</div>}
    </Component>
  );
};

export default Card;
