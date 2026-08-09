import { testConnection } from './src/config/database.js';

console.log('🚀 Probando conexión...');
await testConnection();