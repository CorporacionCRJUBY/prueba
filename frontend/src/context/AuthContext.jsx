/**
 * ============================================
 * AUTH CONTEXT - Contexto de autenticación
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import { authApi } from '../api';
import toast from 'react-hot-toast';

// Crear el contexto
export const AuthContext = createContext(null);

// Hook personalizado para usar el contexto
export const useAuthContext = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext debe ser usado dentro de un AuthProvider');
  }
  return context;
};

// Provider Component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [error, setError] = useState(null);
  const [initialized, setInitialized] = useState(false);

  // Cargar usuario desde el token
  const loadUser = useCallback(async () => {
    const storedToken = localStorage.getItem('token');
    if (!storedToken) {
      setLoading(false);
      setInitialized(true);
      return;
    }

    try {
      const response = await authApi.getMe();
      setUser(response?.data || response);
      setError(null);
    } catch (err) {
      console.error('Error loading user:', err);
      // Si el token es inválido, limpiar
      if (err.response?.status === 401) {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
      }
      setError(err.response?.data?.message || 'Error al cargar usuario');
    } finally {
      setLoading(false);
      setInitialized(true);
    }
  }, []);

  // Efecto para cargar usuario cuando el token cambia
  useEffect(() => {
    if (token) {
      loadUser();
    } else {
      setLoading(false);
      setUser(null);
      setInitialized(true);
    }
  }, [token, loadUser]);

  // Iniciar sesión
  const login = useCallback(async (username, password) => {
    try {
      setLoading(true);
      setError(null);
      const response = await authApi.login(username, password);
      const data = response?.data || response;
      const { token: newToken, user: userData } = data;
      
      // Guardar token en localStorage
      localStorage.setItem('token', newToken);
      setToken(newToken);
      setUser(userData);
      
      const displayName = userData?.nombres || userData?.username || 'Usuario';
      toast.success(`¡Bienvenido ${displayName}!`);
      
      return { success: true, user: userData };
    } catch (err) {
      const message = err.response?.data?.message || 'Error al iniciar sesión';
      setError(message);
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, []);

  // Registrar usuario
  const register = useCallback(async (userData) => {
    try {
      setLoading(true);
      setError(null);
      const response = await authApi.register(userData);
      toast.success('Usuario registrado exitosamente');
      return { success: true, data: response?.data || response };
    } catch (err) {
      const message = err.response?.data?.message || 'Error al registrar usuario';
      setError(message);
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, []);

  // Cambiar contraseña
  const changePassword = useCallback(async (data) => {
    try {
      setLoading(true);
      setError(null);
      await authApi.changePassword(data);
      toast.success('Contraseña actualizada exitosamente');
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Error al cambiar contraseña';
      setError(message);
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, []);

  // Cerrar sesión
  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (err) {
      console.log('Logout error (ignored):', err);
    } finally {
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
      setError(null);
      toast.success('Sesión cerrada');
    }
  }, []);

  // Verificar si el usuario tiene un rol específico
  const hasRole = useCallback((roles) => {
    if (!user) {return false;}
    const rolesArray = Array.isArray(roles) ? roles : [roles];
    return rolesArray.includes(user.rol);
  }, [user]);

  // Verificar si el usuario tiene un permiso específico
  const hasPermission = useCallback((permission) => {
    if (!user) {return false;}
    if (user.rol === 'SUPER_ADMIN') {return true;}
    // Aquí se pueden agregar lógicas de permisos más específicas
    return true;
  }, [user]);

  // Verificar si está autenticado
  const isAuthenticated = useMemo(() => !!user, [user]);

  // Valor del contexto memoizado para evitar re-renderizados innecesarios
  const value = useMemo(() => ({
    user,
    loading,
    error,
    isAuthenticated,
    token,
    initialized,
    login,
    register,
    logout,
    changePassword,
    loadUser,
    hasRole,
    hasPermission,
  }), [
    user,
    loading,
    error,
    isAuthenticated,
    token,
    initialized,
    login,
    register,
    logout,
    changePassword,
    loadUser,
    hasRole,
    hasPermission,
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;