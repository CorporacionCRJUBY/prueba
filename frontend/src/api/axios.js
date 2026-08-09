// src/api/axios.js
import axios from 'axios';
import { API_CONFIG } from './config.js';
import browserAdapter from './browserAdapter.js';

const api = axios.create({
  baseURL: API_CONFIG.baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
  adapter: browserAdapter,
});

if (import.meta.env.DEV) {
  console.log(`🌐 API baseURL: ${API_CONFIG.baseURL}`);
  console.log(`📦 Using browserAdapter (in-browser SQLite WASM) — fully self-contained demo`);
}

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (import.meta.env.DEV) {
      console.log(`🚀 ${config.method?.toUpperCase()} ${config.url}`, config.params || config.data);
    }
    
    return config;
  },
  (error) => {
    console.error('❌ Request interceptor error:', error);
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.log(`✅ ${response.config.method?.toUpperCase()} ${response.config.url} - Status: ${response.status}`);
    }
    return response.data;
  },
  (error) => {
    if (!error.response) {
      console.error('❌ Network error:', error.message);
      return Promise.reject({
        success: false,
        message: 'Error de conexión al servidor. Verifica tu conexión a internet.',
        originalError: error
      });
    }

    if (import.meta.env.DEV) {
      console.error('❌ Response error:', {
        status: error.response.status,
        url: error.config?.url,
        method: error.config?.method,
        data: error.response.data,
        message: error.message
      });
    }

    if (error.response?.status === 401) {
      const token = localStorage.getItem('token');
      if (token) {
        console.warn('⚠️ Token expirado o inválido. Redirigiendo a login...');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (!window.location.hash.includes('/login') && !window.location.pathname.includes('/login')) {
          window.location.hash = '#/login';
        }
      }
    }

    if (error.response?.status === 400) {
      const errorData = error.response.data;
      if (errorData.errors) {
        const errorMessages = errorData.errors.map(err => err.msg || err.message).join(', ');
        return Promise.reject({
          success: false,
          message: errorData.message || 'Error de validación',
          errors: errorData.errors,
          originalError: error
        });
      }
    }

    if (error.response?.status === 404) {
      return Promise.reject({
        success: false,
        message: error.response.data?.message || 'Recurso no encontrado',
        originalError: error
      });
    }

    if (error.response?.status === 403) {
      return Promise.reject({
        success: false,
        message: error.response.data?.message || 'No tienes permisos para realizar esta acción',
        originalError: error
      });
    }

    if (error.response?.status >= 500) {
      return Promise.reject({
        success: false,
        message: 'Error interno del servidor. Por favor, intenta más tarde.',
        originalError: error
      });
    }

    return Promise.reject({
      success: false,
      message: error.response?.data?.message || error.message || 'Error en la solicitud',
      status: error.response?.status,
      originalError: error
    });
  }
);

export default api;
