/**
 * ============================================
 * SELECT - Componente de selección accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { forwardRef } from 'react';

const Select = forwardRef(({
  label,
  name,
  value,
  onChange,
  onBlur,
  options = [],
  placeholder,
  error,
  required,
  disabled,
  className = '',
  id,
  ...props
}, ref) => {
  const selectId = id || name || `select-${Math.random().toString(36).substr(2, 9)}`;
  const errorId = `${selectId}-error`;

  return (
    <div className={`form-group ${className}`}>
      {label && (
        <label className="form-label" htmlFor={selectId}>
          {label}
          {required && <span className="required" aria-hidden="true">*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        required={required}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        className={`form-control ${error ? 'error' : ''}`}
        {...props}
      >
        {placeholder && (
          <option value="">{placeholder}</option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <div id={errorId} className="form-error" role="alert">
          {error}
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
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2364748b' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right var(--spacing-3) center;
          padding-right: 40px;
          cursor: pointer;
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
        .form-error {
          color: var(--error);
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

Select.displayName = 'Select';

export default Select;