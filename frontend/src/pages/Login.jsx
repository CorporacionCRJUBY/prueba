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
          alt="Logotipo New Direction Academy - Academic Administration Program" 
          className="auth-logo-img"
          style={{
            display: 'block',
            margin: '0 auto var(--spacing-4)',
            maxWidth: '160px',
            width: '100%',
            height: 'auto'
          }}
          onError={(e) => {
            e.target.style.display = 'none';
          }}
        />
        <h1>NEW DIRECTION ACADEMY</h1>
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

    </AuthLayout>
  );
};

export default Login;