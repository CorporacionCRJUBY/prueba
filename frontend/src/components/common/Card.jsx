/**
 * ============================================
 * CARD - Componente de tarjeta accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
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

  return (
    <Component 
      className={`card ${variants[variant]} ${className}`} 
      {...props}
    >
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
      <style>{`
        .card {
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          padding: var(--spacing-6);
          transition: all 0.3s ease;
          border: 1px solid var(--border-color);
          position: relative;
          overflow: hidden;
          box-shadow: var(--shadow-sm);
        }
        .card:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .card:hover {
          border-color: var(--gray-300);
          box-shadow: var(--shadow-md);
        }
        .card-bordered {
          border-width: 2px;
        }
        .card-elevated {
          box-shadow: var(--shadow-md);
        }
        .card-glass {
          background: var(--bg-card);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1px solid var(--border-color);
        }
        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: var(--spacing-4);
          padding-bottom: var(--spacing-3);
          border-bottom: 1px solid var(--border-color);
          gap: var(--spacing-3);
        }
        .card-title {
          font-size: var(--text-lg);
          font-weight: var(--font-weight-semibold);
          color: var(--text-primary);
          line-height: 1.3;
        }
        .card-subtitle {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          margin-top: var(--spacing-1);
        }
        .card-body {
          padding: var(--spacing-1) 0;
        }
        .card-footer {
          margin-top: var(--spacing-4);
          padding-top: var(--spacing-3);
          border-top: 1px solid var(--border-color);
        }
        .card-actions {
          display: flex;
          gap: var(--spacing-2);
          flex-wrap: wrap;
        }
        @media (prefers-reduced-motion: reduce) {
          .card {
            transition: none;
          }
          .card:hover {
            transform: none;
          }
        }
        @media (prefers-contrast: high) {
          .card {
            border: 2px solid var(--text-primary);
          }
        }
        @media (max-width: 768px) {
          .card {
            padding: var(--spacing-4);
          }
          .card-header {
            flex-direction: column;
            align-items: stretch;
          }
        }
      `}</style>
    </Component>
  );
};

export default Card;