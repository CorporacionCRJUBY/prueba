/**
 * ============================================
 * INPUT · Componente de entrada accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Estilos centralizados en `base.css` (clases .form-*).
 * ============================================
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
  hint,
  ...props
}, ref) => {
  const inputId = id || name || `input-${Math.random().toString(36).substr(2, 9)}`;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const describedBy = [
    error ? errorId : '',
    hint && !error ? hintId : '',
    props['aria-describedby'] || ''
  ].filter(Boolean).join(' ') || undefined;

  return (
    <div className={`form-group ${className}`.trim()}>
      {label && (
        <label className="form-label" htmlFor={inputId}>
          {label}
          {required && <span className="required" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="input-wrapper">
        {icon && iconPosition === 'left' && (
          <span className="input-icon input-icon-left" aria-hidden="true">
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
          aria-describedby={describedBy}
          className={`form-control ${icon && iconPosition === 'left' ? 'has-icon-left' : ''} ${icon && iconPosition === 'right' ? 'has-icon-right' : ''} ${error ? 'error' : ''}`.trim()}
          {...props}
        />
        {icon && iconPosition === 'right' && (
          <span className="input-icon input-icon-right" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      {error && (
        <div id={errorId} className="form-error" role="alert">
          {error}
        </div>
      )}
      {hint && !error && (
        <div id={hintId} className="form-hint">
          {hint}
        </div>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
