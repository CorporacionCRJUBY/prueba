/**
 * ============================================
 * MODAL - Componente de modal accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useEffect, useRef } from 'react';
import Button from './Button';

const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  closeOnOverlayClick = true,
  className = ''
}) => {
  const modalRef = useRef(null);
  const initialFocusRef = useRef(null);

  const sizes = {
    sm: '400px',
    md: '600px',
    lg: '800px',
    xl: '1000px',
    full: '95%'
  };

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = 'var(--scrollbar-width, 0px)';
      
      if (initialFocusRef.current) {
        initialFocusRef.current.focus();
      }
    } else {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0';
    }
    return () => {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0';
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.setProperty('--scrollbar-width', `${scrollbarWidth}px`);
    }
  }, [isOpen]);

  if (!isOpen) {return null;}

  return (
    <div 
      className={`modal-overlay ${className}`}
      onClick={closeOnOverlayClick ? onClose : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 'var(--spacing-4)',
        animation: 'fadeIn 0.3s ease'
      }}
    >
      <div 
        ref={modalRef}
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius-xl)',
          width: '100%',
          maxWidth: sizes[size] || sizes.md,
          maxHeight: '90vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          animation: 'scaleIn 0.3s ease',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-xl)'
        }}
      >
        <div className="modal-header" style={{
          padding: 'var(--spacing-4) var(--spacing-5)',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0,
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0'
        }}>
          <h3 id="modal-title" className="modal-title" style={{
            fontSize: 'var(--text-xl)',
            fontWeight: 'var(--font-weight-bold)',
            margin: 0,
            color: 'var(--text-primary)'
          }}>
            {title}
          </h3>
          <button
            className="modal-close"
            onClick={onClose}
            aria-label="Cerrar modal"
            ref={initialFocusRef}
            style={{
              background: 'none',
              border: 'none',
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              fontSize: 'var(--text-xl)',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              transition: 'all 0.3s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--gray-100)';
              e.currentTarget.style.color = 'var(--text-primary)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'var(--text-secondary)';
            }}
          >
            ✕
          </button>
        </div>

        <div className="modal-body" style={{
          padding: 'var(--spacing-5)',
          overflowY: 'auto',
          flex: 1
        }}>
          {children}
        </div>

        {footer && (
          <div className="modal-footer" style={{
            padding: 'var(--spacing-3) var(--spacing-5)',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 'var(--spacing-2)',
            flexShrink: 0,
            background: 'var(--bg-card)',
            borderRadius: '0 0 var(--radius-xl) var(--radius-xl)'
          }}>
            {footer}
          </div>
        )}
      </div>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .modal-overlay:focus-visible {
          outline: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .modal-overlay,
          .modal-content {
            animation: none;
          }
        }
        @media (max-width: 768px) {
          .modal-content {
            margin: var(--spacing-2);
            max-height: 95vh;
            border-radius: var(--radius-lg);
          }
          .modal-header { padding: var(--spacing-3) var(--spacing-4); }
          .modal-body { padding: var(--spacing-4); }
          .modal-footer { padding: var(--spacing-2) var(--spacing-4); }
        }
        @media (prefers-contrast: high) {
          .modal-content {
            border: 2px solid var(--text-primary);
          }
          .modal-close:focus-visible {
            outline: 3px solid var(--text-primary);
            outline-offset: 3px;
          }
        }
      `}</style>
    </div>
  );
};

export default Modal;