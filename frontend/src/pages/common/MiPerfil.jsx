/**
 * ============================================
 * MI PERFIL - Página de perfil del usuario
 * ============================================
 * Funciona para TODOS los roles (admin, docente, estudiante, padre)
 * Permite ver y editar datos personales + cambiar contraseña
 * ============================================
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { authApi } from '../../api';
import toast from 'react-hot-toast';

const MiPerfil = () => {
  const { user, loadUser, changePassword } = useAuth();
  const [activeTab, setActiveTab] = useState('info');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form de info personal
  const [profileForm, setProfileForm] = useState({
    nombres: '',
    apellidos: '',
    email: '',
    username: '',
    foto_url: '',
  });

  // Form de contraseña
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Errores de validación
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (user) {
      setProfileForm({
        nombres: user.nombres || '',
        apellidos: user.apellidos || '',
        email: user.email || '',
        username: user.username || '',
        foto_url: user.foto_url || '',
      });
    }
  }, [user]);

  // ============================
  // HANDLERS
  // ============================

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const validateProfile = () => {
    const newErrors = {};
    if (!profileForm.nombres.trim()) newErrors.nombres = 'Los nombres son requeridos';
    if (!profileForm.apellidos.trim()) newErrors.apellidos = 'Los apellidos son requeridos';
    if (!profileForm.email.trim()) {
      newErrors.email = 'El email es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email)) {
      newErrors.email = 'El email no es válido';
    }
    if (!profileForm.username.trim()) newErrors.username = 'El usuario es requerido';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePassword = () => {
    const newErrors = {};
    if (!passwordForm.currentPassword) newErrors.currentPassword = 'Ingrese su contraseña actual';
    if (!passwordForm.newPassword) {
      newErrors.newPassword = 'Ingrese la nueva contraseña';
    } else if (passwordForm.newPassword.length < 6) {
      newErrors.newPassword = 'La contraseña debe tener al menos 6 caracteres';
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!validateProfile()) return;

    setSaving(true);
    try {
      const response = await authApi.updateProfile({
        nombres: profileForm.nombres,
        apellidos: profileForm.apellidos,
        email: profileForm.email,
        foto_url: profileForm.foto_url,
      });
      toast.success('Perfil actualizado exitosamente');
      // Recargar datos del usuario en el contexto
      await loadUser();
    } catch (err) {
      const message = err?.data?.message || err?.message || 'Error al actualizar el perfil';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!validatePassword()) return;

    setSaving(true);
    try {
      const result = await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      if (result.success) {
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        toast.error(result.error || 'Error al cambiar la contraseña');
      }
    } catch (err) {
      const message = err?.data?.message || err?.message || 'Error al cambiar la contraseña';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  // ============================
  // HELPERS
  // ============================

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getRoleLabel = (rol) => {
    const labels = {
      'SUPER_ADMIN': 'Super Administrador',
      'ADMIN': 'Administrador',
      'DIRECTOR': 'Director',
      'COORDINADOR': 'Coordinador',
      'SECRETARIA': 'Secretaria',
      'DOCENTE': 'Docente',
      'ESTUDIANTE': 'Estudiante',
      'PADRE': 'Padre / Apoderado',
    };
    return labels[rol] || rol || 'Usuario';
  };

  const getRoleColor = (rol) => {
    const colors = {
      'SUPER_ADMIN': '#dc2626',
      'ADMIN': '#2563eb',
      'DIRECTOR': '#7c3aed',
      'COORDINADOR': '#0891b2',
      'SECRETARIA': '#db2777',
      'DOCENTE': '#059669',
      'ESTUDIANTE': '#d97706',
      'PADRE': '#4f46e5',
    };
    return colors[rol] || '#6b7280';
  };

  // ============================
  // RENDER
  // ============================

  if (!user) {
    return (
      <div className="perfil-loading">
        <div className="spinner" aria-hidden="true"></div>
        <p>Cargando perfil...</p>
      </div>
    );
  }

  return (
    <div className="perfil-container">
      {/* Header del perfil */}
      <div className="perfil-header-card">
        <div className="perfil-avatar-large" style={{ background: getRoleColor(user.rol) }}>
          {user.foto_url ? (
            <img src={user.foto_url} alt={`Foto de ${user.nombres}`} />
          ) : (
            getInitials(`${user.nombres || ''} ${user.apellidos || ''}`)
          )}
        </div>
        <div className="perfil-header-info">
          <h2>{user.nombres} {user.apellidos}</h2>
          <p className="perfil-username">@{user.username}</p>
          <span className="perfil-role-badge" style={{ background: getRoleColor(user.rol) }}>
            {getRoleLabel(user.rol)}
          </span>
        </div>
        <div className="perfil-meta">
          <div className="perfil-meta-item">
            <span className="meta-label">Email</span>
            <span className="meta-value">{user.email || '—'}</span>
          </div>
          <div className="perfil-meta-item">
            <span className="meta-label">Último acceso</span>
            <span className="meta-value">
              {user.ultimo_login
                ? new Date(user.ultimo_login).toLocaleString('es-PE', {
                    day: '2-digit', month: '2-digit', year: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                  })
                : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="perfil-tabs">
        <button
          className={`perfil-tab ${activeTab === 'info' ? 'active' : ''}`}
          onClick={() => setActiveTab('info')}
          role="tab"
          aria-selected={activeTab === 'info'}
        >
          <span aria-hidden="true">👤</span> Información Personal
        </button>
        <button
          className={`perfil-tab ${activeTab === 'password' ? 'active' : ''}`}
          onClick={() => setActiveTab('password')}
          role="tab"
          aria-selected={activeTab === 'password'}
        >
          <span aria-hidden="true">🔒</span> Cambiar Contraseña
        </button>
      </div>

      {/* Contenido del tab activo */}
      <div className="perfil-content">
        {/* TAB: Información Personal */}
        {activeTab === 'info' && (
          <form className="perfil-form" onSubmit={handleSaveProfile}>
            <div className="perfil-form-row">
              <div className="perfil-form-group">
                <label htmlFor="nombres">Nombres *</label>
                <input
                  type="text"
                  id="nombres"
                  name="nombres"
                  value={profileForm.nombres}
                  onChange={handleProfileChange}
                  className={errors.nombres ? 'error' : ''}
                  placeholder="Ingrese sus nombres"
                />
                {errors.nombres && <span className="field-error">{errors.nombres}</span>}
              </div>
              <div className="perfil-form-group">
                <label htmlFor="apellidos">Apellidos *</label>
                <input
                  type="text"
                  id="apellidos"
                  name="apellidos"
                  value={profileForm.apellidos}
                  onChange={handleProfileChange}
                  className={errors.apellidos ? 'error' : ''}
                  placeholder="Ingrese sus apellidos"
                />
                {errors.apellidos && <span className="field-error">{errors.apellidos}</span>}
              </div>
            </div>

            <div className="perfil-form-row">
              <div className="perfil-form-group">
                <label htmlFor="username">Usuario</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={profileForm.username}
                  onChange={handleProfileChange}
                  disabled
                  className="disabled-field"
                  title="El nombre de usuario no se puede cambiar"
                />
                <span className="field-hint">El usuario no puede modificarse</span>
              </div>
              <div className="perfil-form-group">
                <label htmlFor="email">Email *</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={profileForm.email}
                  onChange={handleProfileChange}
                  className={errors.email ? 'error' : ''}
                  placeholder="correo@ejemplo.com"
                />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>
            </div>

            <div className="perfil-form-row">
              <div className="perfil-form-group">
                <label htmlFor="rol">Rol</label>
                <input
                  type="text"
                  id="rol"
                  value={getRoleLabel(user.rol)}
                  disabled
                  className="disabled-field"
                />
                <span className="field-hint">El rol es asignado por el administrador</span>
              </div>
              <div className="perfil-form-group">
                <label htmlFor="foto_url">URL de Foto</label>
                <input
                  type="text"
                  id="foto_url"
                  name="foto_url"
                  value={profileForm.foto_url}
                  onChange={handleProfileChange}
                  placeholder="https://ejemplo.com/mi-foto.jpg"
                />
              </div>
            </div>

            <div className="perfil-form-actions">
              <button type="submit" className="btn-save" disabled={saving}>
                {saving ? 'Guardando...' : '💾 Guardar Cambios'}
              </button>
              <button
                type="button"
                className="btn-cancel"
                onClick={() => {
                  setProfileForm({
                    nombres: user.nombres || '',
                    apellidos: user.apellidos || '',
                    email: user.email || '',
                    username: user.username || '',
                    foto_url: user.foto_url || '',
                  });
                  setErrors({});
                }}
                disabled={saving}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {/* TAB: Cambiar Contraseña */}
        {activeTab === 'password' && (
          <form className="perfil-form" onSubmit={handleChangePassword}>
            <div className="perfil-form-group">
              <label htmlFor="currentPassword">Contraseña Actual *</label>
              <input
                type="password"
                id="currentPassword"
                name="currentPassword"
                value={passwordForm.currentPassword}
                onChange={handlePasswordChange}
                className={errors.currentPassword ? 'error' : ''}
                placeholder="Ingrese su contraseña actual"
                autoComplete="current-password"
              />
              {errors.currentPassword && <span className="field-error">{errors.currentPassword}</span>}
            </div>

            <div className="perfil-form-row">
              <div className="perfil-form-group">
                <label htmlFor="newPassword">Nueva Contraseña *</label>
                <input
                  type="password"
                  id="newPassword"
                  name="newPassword"
                  value={passwordForm.newPassword}
                  onChange={handlePasswordChange}
                  className={errors.newPassword ? 'error' : ''}
                  placeholder="Mínimo 6 caracteres"
                  autoComplete="new-password"
                />
                {errors.newPassword && <span className="field-error">{errors.newPassword}</span>}
              </div>
              <div className="perfil-form-group">
                <label htmlFor="confirmPassword">Confirmar Contraseña *</label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordChange}
                  className={errors.confirmPassword ? 'error' : ''}
                  placeholder="Repita la nueva contraseña"
                  autoComplete="new-password"
                />
                {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}
              </div>
            </div>

            <div className="password-security-note">
              <span aria-hidden="true">💡</span>
              <p>Use una contraseña de al menos 6 caracteres. Combine letras, números y símbolos para mayor seguridad.</p>
            </div>

            <div className="perfil-form-actions">
              <button type="submit" className="btn-save" disabled={saving}>
                {saving ? 'Actualizando...' : '🔒 Cambiar Contraseña'}
              </button>
              <button
                type="button"
                className="btn-cancel"
                onClick={() => {
                  setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                  setErrors({});
                }}
                disabled={saving}
              >
                Limpiar
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Estilos */}
      
    </div>
  );
};

export default MiPerfil;
