/**
 * ============================================
 * AUTH LAYOUT - Layout de autenticación
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 * 
 * Brand: ACADEMIX - Academic Administration Program
 * ============================================
 */

import React from 'react';

const AuthLayout = ({ children }) => {
  return (
    <div className="auth-layout">
      <div className="orb orb-1" aria-hidden="true" />
      <div className="orb orb-2" aria-hidden="true" />
      
      <div className="auth-container">
        <div className="auth-card" role="main" aria-label="Authentication Form">
          {/* Logo - solo aquí, sin texto duplicado */}
          <div className="auth-logo">
            <img 
              src={`${import.meta.env.BASE_URL}logo.png`}
              alt="Logotipo ACADEMIX - Programa de Administración Académica" 
              className="auth-logo-img"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
          
          {/* Aquí se renderiza el formulario (Login o Register) */}
          {children}
        </div>
      </div>

      <style>{`
        /* === LAYOUT PRINCIPAL === */
        .auth-layout {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: var(--spacing-4);
          position: relative;
          background: var(--bg-page);
          overflow: hidden;
        }
        .auth-layout:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        
        /* === FONDO CON GRADIENTES (navy + dorado del logo) === */
        .auth-layout::before {
          content: '';
          position: absolute;
          inset: 0;
          background: 
            radial-gradient(ellipse at 20% 50%, rgba(15, 41, 81, 0.12) 0%, transparent 60%),
            radial-gradient(ellipse at 80% 50%, rgba(201, 169, 97, 0.10) 0%, transparent 60%),
            radial-gradient(ellipse at 50% 100%, rgba(15, 41, 81, 0.08) 0%, transparent 50%);
          z-index: 0;
        }
        
        /* === ORB DECORATIVOS === */
        .orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          opacity: 0.25;
          z-index: 0;
          animation: floatOrb 8s ease-in-out infinite alternate;
        }
        .orb-1 {
          width: 400px;
          height: 400px;
          background: var(--primary-900);
          top: -100px;
          right: -100px;
          animation-delay: 0s;
        }
        .orb-2 {
          width: 300px;
          height: 300px;
          background: var(--accent);
          bottom: -50px;
          left: -50px;
          animation-delay: 4s;
        }
        @keyframes floatOrb {
          0% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -20px) scale(1.1); }
          66% { transform: translate(-20px, 30px) scale(0.9); }
          100% { transform: translate(20px, 10px) scale(1.05); }
        }
        @media (prefers-reduced-motion: reduce) {
          .orb {
            animation: none;
          }
        }
        
        /* === CONTENEDOR === */
        .auth-container {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 440px;
        }
        
        /* === TARJETA DE AUTENTICACIÓN === */
        .auth-card {
          background: var(--bg-card);
          padding: var(--spacing-8) var(--spacing-10) var(--spacing-8);
          border-radius: var(--radius-xl);
          border: 1px solid var(--border-color);
          box-shadow: var(--shadow-xl);
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }
        .auth-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: linear-gradient(90deg, var(--primary-900), var(--accent), var(--primary-900));
        }
        .auth-card:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .auth-card:hover {
          border-color: var(--secondary-300);
          box-shadow: var(--shadow-xl);
        }
        
        /* === LOGO - SOLO IMAGEN === */
        .auth-card .auth-logo {
          text-align: center;
          margin-bottom: var(--spacing-6);
        }
        .auth-card .auth-logo .auth-logo-img {
          max-width: 120px;
          height: auto;
          margin: 0 auto var(--spacing-3);
          display: block;
          border-radius: var(--radius-lg);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
          transition: all 0.3s ease;
        }
        .auth-card .auth-logo .auth-logo-img:hover {
          transform: scale(1.02);
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
        }
        
        /* === RESPONSIVE === */
        @media (max-width: 480px) {
          .auth-card {
            padding: var(--spacing-5);
          }
          .auth-card .auth-logo .auth-logo-img {
            max-width: 80px;
          }
        }
        
        /* === REDUCIR MOVIMIENTO === */
        @media (prefers-reduced-motion: reduce) {
          .auth-card .auth-logo .auth-logo-img {
            transition: none;
          }
          .auth-card .auth-logo .auth-logo-img:hover {
            transform: none;
          }
        }
        
        /* === ALTO CONTRASTE === */
        @media (prefers-contrast: high) {
          .auth-card {
            border: 2px solid var(--text-primary);
          }
          .auth-card:focus-visible {
            outline: 3px solid var(--text-primary);
            outline-offset: 3px;
          }
        }
      `}</style>
    </div>
  );
};

export default AuthLayout;