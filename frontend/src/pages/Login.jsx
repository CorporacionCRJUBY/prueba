/**
 * ============================================
 * LOGIN - Página de inicio de sesión
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 * 
 * Brand: ACADEMIX - Academic Administration Program
 * ============================================
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import Alert from '../components/common/Alert';
import AuthLayout from '../components/layout/AuthLayout';

const Login = () => {
  const navigate = useNavigate();
  const { login, loading, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({
    username: 'admin',
    password: 'Admin123!'
  });
  const [errors, setErrors] = useState({});
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/admin');
    }
  }, [isAuthenticated, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    if (loginError) {
      setLoginError('');
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.username) {newErrors.username = 'El usuario / email es requerido';}
    if (!formData.password) {newErrors.password = 'La contraseña es requerida';}
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {return;}

    const result = await login(formData.username, formData.password);
    
    if (result.success) {
      const rol = result.user?.rol || 'ADMIN';
      const routes = {
        'SUPER_ADMIN': '/admin',
        'ADMIN': '/admin',
        'DIRECTOR': '/admin',
        'COORDINADOR': '/admin',
        'SECRETARIA': '/admin',
        'DOCENTE': '/docente',
        'ESTUDIANTE': '/estudiante',
        'PADRE': '/padres'
      };
      navigate(routes[rol] || '/admin');
    } else {
      setLoginError(result.error || 'Credenciales inválidas');
    }
  };

  return (
    <AuthLayout>
      {loginError && (
        <Alert type="error" message={loginError} />
      )}

      {/* TÍTULO - SOLO AQUÍ */}
      <div className="login-header">
        <img 
          src={`${import.meta.env.BASE_URL}logo.png`}
          alt="Logotipo ACADEMIX - Programa de Administración Académica" 
          className="auth-logo-img"
          style={{
            display: 'block',
            margin: '0 auto var(--spacing-4)',
            maxWidth: '112px',
            width: '100%',
            height: 'auto'
          }}
          onError={(e) => {
            e.target.style.display = 'none';
          }}
        />
        <h1>ACADEMIX</h1>
        <p className="subtitle">PROGRAMA DE ADMINISTRACIÓN ACADÉMICA</p>
        <p className="subtitle-en">Academic Administration Program</p>
      </div>

      {/* FORMULARIO */}
      <form onSubmit={handleSubmit} className="login-form">
        <Input
          label="Usuario / Email"
          name="username"
          type="text"
          placeholder="admin o admin@academix.com"
          value={formData.username}
          onChange={handleChange}
          error={errors.username}
          required
          autoComplete="username"
          icon="👤"
        />

        <Input
          label="Contraseña"
          name="password"
          type="password"
          placeholder="Ingrese su contraseña"
          value={formData.password}
          onChange={handleChange}
          error={errors.password}
          required
          icon="🔒"
        />

        <Button 
          type="submit" 
          variant="primary" 
          fullWidth
          loading={loading}
        >
          Iniciar Sesión
        </Button>
      </form>

      <div className="auth-divider">o</div>

      <div className="auth-footer">
        <p>
          ¿Necesitas una cuenta? Contacta al equipo de TI / soporte del colegio.
        </p>
        <div className="demo-credentials">
          <span>
            <span className="demo-label">Usuario:</span>
            <span className="demo-value">admin@academix.com</span>
          </span>
          <span>
            <span className="demo-label">Contraseña:</span>
            <span className="demo-value">Admin123!</span>
          </span>
        </div>
      </div>

      <style>{`
        /* === HEADER DEL LOGIN === */
        .login-header {
          text-align: center;
          margin-bottom: var(--spacing-6);
          position: relative;
        }
        .login-header h1 {
          font-size: var(--text-3xl);
          font-weight: var(--font-weight-bold);
          color: var(--primary-900);
          letter-spacing: 3px;
          margin: 0;
          line-height: 1.2;
          position: relative;
          display: inline-block;
        }
        .login-header h1::after {
          content: '';
          display: block;
          width: 48px;
          height: 3px;
          background: var(--accent);
          border-radius: var(--radius-full);
          margin: var(--spacing-2) auto 0;
        }
        .login-header .subtitle {
          font-size: var(--text-sm);
          font-weight: var(--font-weight-medium);
          color: var(--primary-700);
          letter-spacing: 1px;
          margin: var(--spacing-2) 0 0;
          text-transform: uppercase;
        }
        .login-header .subtitle-en {
          font-size: var(--text-xs);
          color: var(--text-secondary);
          letter-spacing: 0.5px;
          margin: var(--spacing-1) 0 0;
          font-style: italic;
        }
        
        /* === FORMULARIO === */
        .login-form {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-4);
        }
        
        /* === DIVISOR === */
        .auth-divider {
          display: flex;
          align-items: center;
          margin: var(--spacing-4) 0;
          color: var(--text-secondary);
          font-size: var(--text-sm);
          font-weight: var(--font-weight-medium);
        }
        .auth-divider::before,
        .auth-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: linear-gradient(to right, transparent, var(--accent), transparent);
        }
        .auth-divider::before {
          margin-right: var(--spacing-4);
        }
        .auth-divider::after {
          margin-left: var(--spacing-4);
        }
        
        /* === FOOTER === */
        .auth-footer {
          margin-top: var(--spacing-4);
          text-align: center;
          font-size: var(--text-sm);
          color: var(--text-secondary);
        }
        .auth-footer a {
          color: var(--primary-500);
          text-decoration: none;
          font-weight: var(--font-weight-medium);
        }
        .auth-footer a:hover {
          text-decoration: underline;
        }
        
        /* === CREDENCIALES DEMO === */
        .demo-credentials {
          display: flex;
          justify-content: center;
          gap: var(--spacing-4);
          flex-wrap: wrap;
          font-size: var(--text-xs);
          margin-top: var(--spacing-3);
          padding: var(--spacing-3) var(--spacing-4);
          background: var(--secondary-50);
          border-radius: var(--radius-md);
          border: 1px solid var(--secondary-200);
        }
        .demo-credentials span {
          display: inline-flex;
          align-items: center;
          gap: var(--spacing-2);
        }
        .demo-label {
          color: var(--text-secondary);
          font-weight: var(--font-weight-medium);
        }
        .demo-value {
          color: var(--text-primary);
          font-weight: var(--font-weight-semibold);
          font-family: 'JetBrains Mono', monospace;
          background: var(--gray-100);
          padding: 1px 8px;
          border-radius: var(--radius-sm);
        }
        
        /* === RESPONSIVE === */
        @media (max-width: 480px) {
          .demo-credentials {
            flex-direction: column;
            gap: var(--spacing-2);
            align-items: center;
          }
          .demo-credentials span {
            width: 100%;
            justify-content: center;
          }
          .login-header h1 {
            font-size: var(--text-2xl);
          }
        }
        
        /* === ALTO CONTRASTE === */
        @media (prefers-contrast: high) {
          .demo-credentials {
            border: 2px solid var(--text-secondary);
          }
          .demo-value {
            border: 1px solid var(--text-secondary);
          }
        }
      `}</style>
    </AuthLayout>
  );
};

export default Login;