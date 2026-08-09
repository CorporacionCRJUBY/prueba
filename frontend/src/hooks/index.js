/**
 * ============================================
 * HOOKS - INDEX
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 * 
 * Punto de entrada para todos los hooks
 * ============================================
 */

export { default as useAuth } from './useAuth.js';
export { default as useIsAuthenticated } from './useAuth.js';
export { default as useCurrentUser } from './useAuth.js';
export { default as useHasRole } from './useAuth.js';
export { default as useAuthActions } from './useAuth.js';
export { default as useFetch } from './useFetch.js';
export { default as useMutation } from './useFetch.js';

// Exportar todo como un objeto
export default {
  useAuth,
  useIsAuthenticated,
  useCurrentUser,
  useHasRole,
  useAuthActions,
  useFetch,
  useMutation,
};