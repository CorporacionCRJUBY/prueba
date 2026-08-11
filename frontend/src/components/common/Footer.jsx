/**
 * ============================================
 * FOOTER · Componente de pie de página accesible
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Estilos centralizados en `base.css` (clases .admin-footer, .footer-*).
 * ============================================
 */

import React from 'react';

const Footer = ({ className = '' }) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={`admin-footer ${className}`.trim()} role="contentinfo">
      <div className="footer-content">
        <span>
          © {currentYear} ERP Colegio — Sistema de Gestión Educativa
        </span>
        <span className="footer-version" aria-label="Versión 1.0.0">
          v1.0.0
        </span>
      </div>
    </footer>
  );
};

export default Footer;
