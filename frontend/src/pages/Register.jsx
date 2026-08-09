/**
 * ============================================
 * REGISTER - Página de registro de usuarios
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Button from '../components/common/Button';
import Alert from '../components/common/Alert';
import AuthLayout from '../components/layout/AuthLayout';
import toast from 'react-hot-toast';

const Register = () => {
  const navigate = useNavigate();
  const { register, loading } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    nombres: '',
    apellidos: '',
    rol: 'ADMIN'
  });
  const [errors, setErrors] = useState({});
  const [registerError, setRegisterError] = useState('');
  const [success, setSuccess] = useState(false);

  const rolOptions = [
    { value: 'ADMIN', label: 'Administrador' },
    { value: 'DIRECTOR', label: 'Director' },
    { value: 'COORDINADOR', label: 'Coordinador' },
    { value: 'DOCENTE', label: 'Docente' },
    { value: 'SECRETARIA', label: 'Secretaria' },
    { value: 'ESTUDIANTE', label: 'Estudiante' },
    { value: 'PADRE', label: 'Padre / Acudiente' },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    if (registerError) {
      setRegisterError('');
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.username || formData.username.length < 3) {
      newErrors.username = 'El usuario debe tener al menos 3 caracteres';
    }
    if (!formData.email) {
      newErrors.email = 'El email es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }
    if (!formData.password || formData.password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
    }
    if (!formData.nombres) {newErrors.nombres = 'Los nombres son requeridos';}
    if (!formData.apellidos) {newErrors.apellidos = 'Los apellidos son requeridos';}
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {return;}

    const { confirmPassword, ...userData } = formData;
    const result = await register(userData);
    
    if (result.success) {
      setSuccess(true);
      toast.success('Usuario registrado exitosamente');
      setTimeout(() => navigate('/login'), 2000);
    } else {
      setRegisterError(result.error || 'Error al registrar usuario');
    }
  };

  if (success) {
    return (
      <AuthLayout>
        <div className="register-success">
          <div className="success-icon" aria-hidden="true">✅</div>
          <h2>¡Registro Exitoso!</h2>
          <p>El usuario ha sido creado correctamente.</p>
          <p className="redirect-text">Redirigiendo al login...</p>
        </div>
        <style>{`
          .register-success {
            text-align: center;
            padding: var(--spacing-4) 0;
          }
          .success-icon {
            font-size: var(--text-5xl);
            margin-bottom: var(--spacing-4);
          }
          .register-success h2 {
            font-size: var(--text-xl);
            color: var(--text-primary);
            margin: 0 0 var(--spacing-2);
          }
          .register-success p {
            color: var(--text-secondary);
            margin: 0;
          }
          .redirect-text {
            font-size: var(--text-sm);
            color: var(--text-secondary);
            margin-top: var(--spacing-4);
          }
        `}</style>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      {registerError && (
        <Alert type="error" message={registerError} />
      )}

      <form onSubmit={handleSubmit} className="register-form">
        <div className="form-row">
          <Input
            label="Usuario"
            name="username"
            placeholder="Nombre de usuario"
            value={formData.username}
            onChange={handleChange}
            error={errors.username}
            required
          />
          <Input
            label="Email"
            name="email"
            type="email"
            placeholder="correo@ejemplo.com"
            value={formData.email}
            onChange={handleChange}
            error={errors.email}
            required
          />
        </div>

        <div className="form-row">
          <Input
            label="Nombres"
            name="nombres"
            placeholder="Nombres completos"
            value={formData.nombres}
            onChange={handleChange}
            error={errors.nombres}
            required
          />
          <Input
            label="Apellidos"
            name="apellidos"
            placeholder="Apellidos completos"
            value={formData.apellidos}
            onChange={handleChange}
            error={errors.apellidos}
            required
          />
        </div>

        <div className="form-row">
          <Input
            label="Contraseña"
            name="password"
            type="password"
            placeholder="Mínimo 6 caracteres"
            value={formData.password}
            onChange={handleChange}
            error={errors.password}
            required
          />
          <Input
            label="Confirmar Contraseña"
            name="confirmPassword"
            type="password"
            placeholder="Repite la contraseña"
            value={formData.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            required
          />
        </div>

        <Select
          label="Rol"
          name="rol"
          value={formData.rol}
          onChange={handleChange}
          options={rolOptions}
        />

        <Button 
          type="submit" 
          variant="primary" 
          fullWidth
          loading={loading}
          style={{ marginTop: '8px' }}
        >
          Registrar Usuario
        </Button>
      </form>

      <div className="auth-footer">
        <p>
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión aquí</Link>
        </p>
      </div>

      <style>{`
        .register-form {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-4);
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--spacing-4);
        }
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
        @media (max-width: 768px) {
          .form-row {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </AuthLayout>
  );
};

export default Register;