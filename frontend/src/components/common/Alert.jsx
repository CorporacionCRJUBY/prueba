/**
 * ============================================
 * ALERT - Componente de alerta accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React from 'react';

const Alert = ({ 
  type = 'info', 
  message, 
  title, 
  onClose, 
  className = '' 
}) => {
  const types = {
    success: {
      icon: '✅',
      bg: 'var(--success-light)',
      border: 'var(--success)',
      color: 'var(--success)',
      role: 'status'
    },
    error: {
      icon: '❌',
      bg: 'var(--danger-light)',
      border: 'var(--danger)',
      color: 'var(--danger)',
      role: 'alert'
    },
    warning: {
      icon: '⚠️',
      bg: 'var(--warning-light)',
      border: 'var(--warning)',
      color: 'var(--warning)',
      role: 'alert'
    },
    info: {
      icon: 'ℹ️',
      bg: 'var(--info-light)',
      border: 'var(--info)',
      color: 'var(--info)',
      role: 'status'
    }
  };

  const style = types[type] || types.info;

  return (
    <div 
      className={`alert alert-${type} ${className}`}
      role={style.role}
      aria-live="polite"
      style={{
        padding: 'var(--spacing-4) var(--spacing-5)',
        borderRadius: 'var(--radius-lg)',
        backgroundColor: style.bg,
        borderLeft: `4px solid ${style.border}`,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 'var(--spacing-3)',
        marginBottom: 'var(--spacing-4)',
        boxShadow: 'var(--shadow-sm)',
        transition: 'all 0.3s ease'
      }}
    >
      <span 
        aria-hidden="true" 
        style={{ 
          fontSize: 'var(--text-xl)', 
          flexShrink: 0,
          marginTop: '2px'
        }}
      >
        {style.icon}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {title && (
          <div 
            style={{ 
              fontWeight: 'var(--font-weight-semibold)', 
              color: style.color,
              marginBottom: 'var(--spacing-1)',
              fontSize: 'var(--text-base)'
            }}
          >
            {title}
          </div>
        )}
        <div style={{ 
          color: 'var(--text-secondary)', 
          fontSize: 'var(--text-sm)', 
          lineHeight: 1.6 
        }}>
          {message}
        </div>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          aria-label="Cerrar alerta"
          style={{
            background: 'none',
            border: 'none',
            fontSize: 'var(--text-lg)',
            cursor: 'pointer',
            color: 'var(--text-secondary)',
            padding: 'var(--spacing-1)',
            borderRadius: 'var(--radius-sm)',
            transition: 'all 0.2s ease',
            flexShrink: 0,
            minWidth: '32px',
            minHeight: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(0,0,0,0.05)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent';
          }}
          onFocus={(e) => {
            e.currentTarget.style.outline = '2px solid var(--primary-500)';
            e.currentTarget.style.outlineOffset = '2px';
          }}
          onBlur={(e) => {
            e.currentTarget.style.outline = 'none';
          }}
        >
          ✕
        </button>
      )}
    </div>
  );
};

export default Alert;