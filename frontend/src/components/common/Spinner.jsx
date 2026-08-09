/**
 * ============================================
 * SPINNER - Componente de carga accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React from 'react';

const Spinner = ({ 
  size = 'md', 
  color = 'primary',
  className = '',
  label = 'Cargando...'
}) => {
  const sizes = {
    sm: '20px',
    md: '40px',
    lg: '60px',
    xl: '80px'
  };

  const colors = {
    primary: 'var(--primary-500)',
    white: 'white',
    gray: 'var(--text-secondary)',
    success: 'var(--success)',
    danger: 'var(--error)',
    warning: 'var(--warning)'
  };

  const sizeValue = sizes[size] || sizes.md;
  const colorValue = colors[color] || colors.primary;

  return (
    <div 
      className={`spinner-container ${className}`} 
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--spacing-3)',
        padding: 'var(--spacing-4)'
      }}
    >
      <div
        className="spinner"
        aria-hidden="true"
        style={{
          width: sizeValue,
          height: sizeValue,
          border: `3px solid ${colorValue}33`,
          borderTopColor: colorValue,
          borderRadius: '50%',
          animation: 'spin 0.8s cubic-bezier(0.4, 0, 0.2, 1) infinite'
        }}
      />
      {label && (
        <span style={{
          fontSize: 'var(--text-sm)',
          color: 'var(--text-secondary)',
          fontWeight: 'var(--font-weight-medium)'
        }}>
          {label}
        </span>
      )}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .spinner-container:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        @media (prefers-reduced-motion: reduce) {
          .spinner {
            animation: none;
          }
        }
        @media (prefers-contrast: high) {
          .spinner {
            border: 3px solid var(--text-primary);
            border-top-color: var(--text-primary);
          }
        }
      `}</style>
    </div>
  );
};

export default Spinner;