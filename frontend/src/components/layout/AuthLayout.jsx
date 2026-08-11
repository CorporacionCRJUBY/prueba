/**
 * ============================================
 * AUTH LAYOUT · Layout de autenticación
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Brand: ACADEMIX — Academic Administration Program
 * Estilos centralizados en `layouts/AuthLayout.css`.
 * ============================================
 */

import React from 'react';

const AuthLayout = ({ children }) => {
  return (
    <div className="auth-layout">
      <div className="orb orb-1" aria-hidden="true" />
      <div className="orb orb-2" aria-hidden="true" />

      <div className="auth-container">
        <div className="auth-card" role="main" aria-label="Formulario de autenticación">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
