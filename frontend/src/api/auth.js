/**
 * ============================================
 * AUTH · Autenticación y gestión de sesión
 * ============================================
 * Servicio de cliente para /auth (login, registro, perfil, contraseña).
 * Gestiona token JWT y datos de usuario en localStorage.
 * Incluye helpers: isAuthenticated, getCurrentUser, getToken, logout.
 */

import api from './axios';

const TOKEN_KEY = 'token';
const USER_KEY = 'user';

const authApi = {
  login: async (username, password) => {
    try {
      const response = await api.post('/auth/login', { username, password });
      
      if (response?.data?.token) {
        localStorage.setItem(TOKEN_KEY, response.data.token);
        localStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
      }
      
      return response;
    } catch (error) {
      console.error('❌ Error en login:', error);
      throw error;
    }
  },
  
  getMe: () => api.get('/auth/me'),
  
  register: (data) => api.post('/auth/register', data),
  
  changePassword: (data) => api.post('/auth/change-password', data),

  updateProfile: (data) => api.put('/auth/profile', data),
  
  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    return Promise.resolve({ success: true, message: 'Sesión cerrada' });
  },
  
  isAuthenticated: () => {
    const token = localStorage.getItem(TOKEN_KEY);
    return !!token;
  },
  
  getCurrentUser: () => {
    const userStr = localStorage.getItem(USER_KEY);
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (e) {
        return null;
      }
    }
    return null;
  },
  
  getToken: () => localStorage.getItem(TOKEN_KEY),
};

export default authApi;