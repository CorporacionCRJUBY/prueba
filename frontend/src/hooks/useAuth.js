/**
 * ============================================
 * USE AUTH - Hooks de autenticación
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 * 
 * Hooks para manejar autenticación en componentes
 * ============================================
 */

import { useContext, useMemo, useCallback } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';

/**
 * Hook principal para usar autenticación
 * Proporciona todo el contexto de autenticación
 * 
 * @returns {Object} { user, loading, error, isAuthenticated, token, login, register, logout, changePassword, loadUser, hasRole, hasPermission }
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  
  return context;
};

/**
 * Hook para verificar si el usuario está autenticado
 * Útil para proteger rutas o componentes
 * 
 * @returns {Object} { isAuthenticated, loading }
 */
export const useIsAuthenticated = () => {
  const { isAuthenticated, loading } = useAuth();
  return useMemo(() => ({ isAuthenticated, loading }), [isAuthenticated, loading]);
};

/**
 * Hook para obtener el usuario actual
 * Útil para mostrar información del usuario en la UI
 * 
 * @returns {Object} { user, loading }
 */
export const useCurrentUser = () => {
  const { user, loading } = useAuth();
  return useMemo(() => ({ user, loading }), [user, loading]);
};

/**
 * Hook para verificar si el usuario tiene un rol específico
 * 
 * @param {string|string[]} roles - Rol o lista de roles permitidos
 * @returns {Object} { hasRole: boolean, loading: boolean }
 */
export const useHasRole = (roles) => {
  const { user, loading } = useAuth();
  
  const hasRole = useMemo(() => {
    if (!user) {return false;}
    const rolesArray = Array.isArray(roles) ? roles : [roles];
    return rolesArray.includes(user.rol);
  }, [user, roles]);
  
  return useMemo(() => ({ hasRole, loading }), [hasRole, loading]);
};

/**
 * Hook para obtener las acciones de autenticación
 * Útil para login, logout, register, etc.
 * 
 * @returns {Object} { login, register, logout, changePassword, loadUser }
 */
export const useAuthActions = () => {
  const { login, register, logout, changePassword, loadUser } = useAuth();
  return useMemo(() => ({ 
    login, 
    register, 
    logout, 
    changePassword, 
    loadUser 
  }), [login, register, logout, changePassword, loadUser]);
};

export default useAuth;