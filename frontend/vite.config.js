/**
 * ============================================
 * VITE CONFIGURATION - ACADEMIX PORTAL
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 * 
 * Configuración que soporta:
 * - GitHub Pages (producción)
 * - Localhost (desarrollo)
 * - Red local (cualquier dispositivo)
 * - Detección automática de entorno
 * ============================================
 */

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Detectar si estamos en producción (GitHub Pages)
const isProduction = process.env.NODE_ENV === 'production';
const isGitHubPages = process.env.GITHUB_PAGES === 'true';

// Determinar la base URL — usar rutas relativas para compatibilidad con
// cualquier sub-path de deployment (S3, GitHub Pages sub-dir, etc.)
const getBase = () => './';

// Detectar si estamos en un entorno de red local
const isNetwork = process.env.HOST === '0.0.0.0' || process.env.NETWORK === 'true';

export default defineConfig({
  // Base URL dinámica según el entorno
  base: getBase(),
  
  plugins: [
    react({
      fastRefresh: true,
      babel: {
        plugins: [
          ['@babel/plugin-transform-react-jsx', { runtime: 'automatic' }],
        ],
      },
    }),
    // Inlines all JS/CSS into a single index.html — no external module fetches,
    // which avoids 403/CORS errors on static hosts (S3) that don't serve
    // CORS headers on .js files.
    viteSingleFile(),
  ],
  
  // Configuración del servidor de desarrollo
  server: {
    port: parseInt(process.env.PORT || '5173', 10),
    host: true, // Permite conexiones desde cualquier dispositivo en la red
    open: process.env.NODE_ENV !== 'production',
    strictPort: false,
    cors: true,
    proxy: {
      '/api': {
        target: process.env.VITE_API_URL || 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, '/api'),
      },
    },
    // Configuración para servir correctamente en red local
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      '.devtunnels.ms',
      '.ngrok.io',
      '.github.dev',
    ],
  },
  
  // Configuración de preview (para pruebas locales)
  preview: {
    port: parseInt(process.env.PREVIEW_PORT || '5173', 10),
    host: true,
    strictPort: false,
    cors: true,
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      '.devtunnels.ms',
      '.ngrok.io',
      '.github.dev',
    ],
  },
  
  // Configuración de build
  build: {
    outDir: 'dist',
    sourcemap: !isProduction,
    minify: isProduction ? 'terser' : false,
    terserOptions: isProduction ? {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info', 'console.debug'],
      },
      format: {
        comments: false,
      },
    } : undefined,
    rollupOptions: {
      // Single-file output: no code splitting, no dynamic imports.
      // This avoids 403 errors when the static host serves ES module chunks
      // without CORS headers (module scripts require CORS).
      output: {
        inlineDynamicImports: true,
        manualChunks: undefined,
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
    // Desactivar modulepreload para evitar problemas de CORS/403 en hosting estático
    modulePreload: false,
    chunkSizeWarningLimit: 2000,
    // Assets públicos
    assetsDir: 'assets',
    // Copiar archivos públicos
    copyPublicDir: true,
  },
  
  // Optimización de dependencias
  optimizeDeps: {
    include: [
      'react', 
      'react-dom', 
      'react-router-dom', 
      'axios', 
      'react-hot-toast',
    ],
    exclude: ['@babel/plugin-transform-react-jsx'],
    esbuildOptions: {
      target: 'es2020',
    },
  },
  
  // CSS
  css: {
    devSourcemap: true,
    modules: {
      localsConvention: 'camelCaseOnly',
    },
    preprocessorOptions: {
      css: {
        // Soporte para CSS moderno
        include: ['**/*.css'],
      },
    },
  },
  
  // Resolución de módulos (aliases)
  resolve: {
    alias: {
      '@': '/src',
      '@components': '/src/components',
      '@pages': '/src/pages',
      '@hooks': '/src/hooks',
      '@utils': '/src/utils',
      '@api': '/src/api',
      '@context': '/src/context',
      '@assets': '/src/assets',
      '@styles': '/src/assets/css',
    },
  },
  
  // Variables de entorno accesibles en el frontend
  envPrefix: 'VITE_',
  
  // Definir variables globales
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '1.0.0'),
    __IS_GITHUB_PAGES__: JSON.stringify(isGitHubPages),
    __IS_PRODUCTION__: JSON.stringify(isProduction),
    __IS_NETWORK__: JSON.stringify(isNetwork),
  },
  
  // Configuración para servir archivos estáticos
  publicDir: 'public',
  
  // Configuración de caché
  cacheDir: '.vite',
});