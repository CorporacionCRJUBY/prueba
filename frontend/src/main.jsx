/**
 * ============================================
 * MAIN - Punto de entrada de la aplicacion
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Seccion 508
 *
 * Configuracion de React, Router, Context y Toaster
 * ============================================
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { I18nProvider } from './i18n/I18nContext';

// Importar CSS — punto de entrada único (index.css importa tokens + App.css)
import './index.css';

// ============================================================
// RENDERIZACION DE LA APLICACION
// ============================================================

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('No se encontro el elemento root en el DOM');
}

createRoot(rootElement).render(
  <StrictMode>
    <HashRouter>
      <I18nProvider>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'var(--bg-card)',
              color: 'var(--text-primary)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--spacing-3) var(--spacing-4)',
              border: '1px solid var(--border-color)',
              boxShadow: 'var(--shadow-lg)',
            },
            success: {
              duration: 3000,
              iconTheme: {
                primary: 'var(--success)',
                secondary: '#fff',
              },
              style: {
                borderLeft: `4px solid var(--success)`,
              },
            },
            error: {
              duration: 4000,
              iconTheme: {
                primary: 'var(--error)',
                secondary: '#fff',
              },
              style: {
                borderLeft: `4px solid var(--error)`,
              },
            },
            loading: {
              duration: 2000,
              style: {
                borderLeft: `4px solid var(--primary-500)`,
              },
            },
          }}
        />
      </AuthProvider>
      </I18nProvider>
    </HashRouter>
  </StrictMode>
);

// ============================================================
// NOTA: Service Worker deshabilitado para despliegue estatico.
// No se necesita /sw.js en el hosting estatico (S3).
// ============================================================
