/**
 * ============================================
 * TEST — Prueba de conexión a BD
 * ============================================
 * Verifica que la conexión a la base de datos
 * esté funcionando correctamente.
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { testConnection } from './src/config/database.js';

console.log('🚀 Probando conexión...');
await testConnection();