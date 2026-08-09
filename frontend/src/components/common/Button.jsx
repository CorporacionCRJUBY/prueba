/**
 * ============================================
 * BUTTON - Componente de botón accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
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

  const baseClasses = `btn ${variants[variant] || variants.primary} ${sizes[size] || ''} ${fullWidth ? 'btn-full' : ''} ${className}`;

  return (
    <button
      type={type}
      className={baseClasses}
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={ariaLabel || (typeof children === 'string' ? children : undefined)}
      aria-busy={loading}
      {...props}
    >
      {loading ? (
        <>
          <span 
            className="spinner-sm" 
            aria-hidden="true"
            style={{
              display: 'inline-block',
              width: '18px',
              height: '18px',
              border: '2px solid currentColor',
              borderTopColor: 'transparent',
              borderRadius: '50%',
              animation: 'spin 0.6s linear infinite',
              marginRight: '8px',
              flexShrink: 0
            }} 
          />
          {children}
        </>
      ) : (
        <>
          {icon && iconPosition === 'left' && (
            <span className="btn-icon" aria-hidden="true" style={{ flexShrink: 0 }}>{icon}</span>
          )}
          {children}
          {icon && iconPosition === 'right' && (
            <span className="btn-icon" aria-hidden="true" style={{ flexShrink: 0 }}>{icon}</span>
          )}
        </>
      )}
      <style>{`
        .btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 10px 20px;
          border: none;
          border-radius: var(--radius-md);
          font-size: var(--text-sm);
          font-weight: var(--font-weight-medium);
          cursor: pointer;
          transition: all 0.25s ease;
          text-decoration: none;
          white-space: nowrap;
          position: relative;
          min-height: 44px;
          min-width: 44px;
          font-family: var(--font-family);
          line-height: 1.2;
        }
        .btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .btn-primary {
          background: var(--primary-500);
          color: white;
        }
        .btn-primary:hover {
          background: var(--primary-600);
          transform: translateY(-1px);
          box-shadow: var(--shadow-md);
        }
        .btn-primary:active {
          transform: translateY(0);
        }
        .btn-secondary {
          background: var(--gray-200);
          color: var(--gray-700);
        }
        .btn-secondary:hover {
          background: var(--gray-300);
          transform: translateY(-1px);
        }
        .btn-success {
          background: var(--success);
          color: white;
        }
        .btn-success:hover {
          background: var(--success-dark);
          transform: translateY(-1px);
          box-shadow: var(--shadow-md);
        }
        .btn-danger {
          background: var(--error);
          color: white;
        }
        .btn-danger:hover {
          background: var(--error-dark);
          transform: translateY(-1px);
          box-shadow: var(--shadow-md);
        }
        .btn-warning {
          background: var(--warning);
          color: white;
        }
        .btn-warning:hover {
          background: var(--warning-dark);
          transform: translateY(-1px);
          box-shadow: var(--shadow-md);
        }
        .btn-outline-primary {
          background: transparent;
          color: var(--primary-500);
          border: 2px solid var(--primary-500);
        }
        .btn-outline-primary:hover {
          background: var(--primary-500);
          color: white;
          transform: translateY(-1px);
          box-shadow: var(--shadow-md);
        }
        .btn-ghost {
          background: transparent;
          color: var(--text-secondary);
        }
        .btn-ghost:hover {
          background: var(--gray-100);
          color: var(--text-primary);
        }
        .btn-sm {
          padding: 6px 14px;
          font-size: var(--text-xs);
          border-radius: var(--radius-sm);
          min-height: 36px;
          min-width: 36px;
        }
        .btn-lg {
          padding: 14px 28px;
          font-size: var(--text-base);
          border-radius: var(--radius-lg);
          min-height: 52px;
          min-width: 52px;
        }
        .btn-full {
          width: 100%;
          justify-content: center;
        }
        .btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          transform: none !important;
          box-shadow: none !important;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .btn {
            transition: none;
          }
          .btn:hover {
            transform: none;
          }
          .spinner-sm {
            animation: none;
          }
        }
        @media (prefers-contrast: high) {
          .btn {
            border: 2px solid currentColor;
          }
          .btn:focus-visible {
            outline: 3px solid var(--text-primary);
            outline-offset: 3px;
          }
        }
      `}</style>
    </button>
  );
};

export default Button;