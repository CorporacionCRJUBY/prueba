/**
 * ============================================
 * FOOTER - Componente de pie de página accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React from 'react';

const Footer = ({ className = '' }) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={`admin-footer ${className}`} role="contentinfo">
      <div className="footer-content">
        <span>
          © {currentYear} ERP Colegio - Sistema de Gestión Educativa
        </span>
        <span className="footer-version" aria-label="Versión 1.0.0">
          v1.0.0
        </span>
      </div>
      <style>{`
        .admin-footer {
          padding: var(--spacing-4) var(--spacing-6);
          background: var(--bg-card);
          border-top: 1px solid var(--border-color);
          text-align: center;
          font-size: var(--text-sm);
          color: var(--text-secondary);
        }
        .admin-footer:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .footer-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          max-width: 1280px;
          margin: 0 auto;
          flex-wrap: wrap;
          gap: var(--spacing-2);
        }
        .footer-version {
          background: var(--gray-100);
          padding: 2px 12px;
          border-radius: var(--radius-full);
          font-size: var(--text-xs);
          font-weight: var(--font-weight-medium);
          color: var(--text-secondary);
        }
        @media (max-width: 768px) {
          .footer-content {
            flex-direction: column;
            text-align: center;
          }
        }
        @media (prefers-contrast: high) {
          .footer-version {
            border: 1px solid var(--text-primary);
          }
        }
      `}</style>
    </footer>
  );
};

export default Footer;