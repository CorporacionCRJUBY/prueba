/**
 * ============================================
 * INPUT - Componente de entrada accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { forwardRef } from 'react';

const Input = forwardRef(({
  label,
  type = 'text',
  name,
  value,
  onChange,
  onBlur,
  placeholder,
  error,
  required,
  disabled,
  className = '',
  icon,
  iconPosition = 'left',
  id,
  ...props
}, ref) => {
  const inputId = id || name || `input-${Math.random().toString(36).substr(2, 9)}`;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  return (
    <div className={`form-group ${className}`}>
      {label && (
        <label className="form-label" htmlFor={inputId}>
          {label}
          {required && <span className="required" aria-hidden="true">*</span>}
        </label>
      )}
      <div style={{ position: 'relative' }}>
        {icon && iconPosition === 'left' && (
          <span 
            className="input-icon input-icon-left" 
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 'var(--spacing-3)',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-secondary)',
              fontSize: 'var(--text-base)',
              pointerEvents: 'none'
            }}
          >
            {icon}
          </span>
        )}
        <input
          ref={ref}
          type={type}
          id={inputId}
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          aria-invalid={!!error}
          aria-describedby={`${error ? errorId : ''} ${props['aria-describedby'] || ''}`.trim() || undefined}
          className={`form-control ${error ? 'error' : ''}`}
          style={{
            paddingLeft: icon && iconPosition === 'left' ? '38px' : undefined,
            paddingRight: icon && iconPosition === 'right' ? '38px' : undefined
          }}
          {...props}
        />
        {icon && iconPosition === 'right' && (
          <span 
            className="input-icon input-icon-right" 
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: 'var(--spacing-3)',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-secondary)',
              fontSize: 'var(--text-base)',
              pointerEvents: 'none'
            }}
          >
            {icon}
          </span>
        )}
      </div>
      {error && (
        <div id={errorId} className="form-error" role="alert">
          {error}
        </div>
      )}
      {props.hint && !error && (
        <div id={hintId} className="form-hint">
          {props.hint}
        </div>
      )}
      <style>{`
        .form-group {
          margin-bottom: var(--spacing-4);
        }
        .form-label {
          display: block;
          margin-bottom: var(--spacing-1);
          font-weight: var(--font-weight-medium);
          font-size: var(--text-sm);
          color: var(--text-primary);
        }
        .required {
          color: var(--error);
          margin-left: 2px;
        }
        .form-control {
          width: 100%;
          padding: var(--spacing-2) var(--spacing-3);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          font-size: var(--text-base);
          transition: all 0.3s ease;
          font-family: var(--font-family);
          background: var(--bg-input);
          color: var(--text-primary);
          min-height: 44px;
        }
        .form-control:focus {
          outline: none;
          border-color: var(--primary-500);
          box-shadow: 0 0 0 3px var(--primary-100);
        }
        .form-control:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .form-control.error {
          border-color: var(--error);
          box-shadow: 0 0 0 3px var(--error-light);
        }
        .form-control:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          background: var(--gray-100);
        }
        .form-control::placeholder {
          color: var(--text-secondary);
        }
        .form-error {
          color: var(--error);
          font-size: var(--text-sm);
          margin-top: var(--spacing-1);
          display: flex;
          align-items: center;
          gap: var(--spacing-1);
        }
        .form-hint {
          color: var(--text-secondary);
          font-size: var(--text-sm);
          margin-top: var(--spacing-1);
        }
        @media (prefers-reduced-motion: reduce) {
          .form-control {
            transition: none;
          }
        }
        @media (prefers-contrast: high) {
          .form-control {
            border: 2px solid var(--text-primary);
          }
          .form-control:focus {
            outline: 3px solid var(--text-primary);
            outline-offset: 2px;
          }
        }
      `}</style>
    </div>
  );
});

Input.displayName = 'Input';

export default Input;