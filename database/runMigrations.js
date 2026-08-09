// database/runMigrations.js
import { promisePool } from '../backend/src/config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const runMigrations = async () => {
  try {
    console.log('🔄 Running database migrations...');
    console.log('📁 Current directory:', __dirname);

    // 1. Ejecutar init.sql
    console.log('📄 Running init.sql...');
    const initSQL = fs.readFileSync(
      path.join(__dirname, 'init.sql'),
      'utf8'
    );
    
    // Dividir en statements individuales (ignorando comentarios y líneas vacías)
    const statements = initSQL
      .split(';')
      .map((stmt) =>
        stmt
          .split('\n')
          .filter((line) => !line.trim().startsWith('--'))
          .join('\n')
          .trim()
      )
      .filter((stmt) => stmt.length > 0);

    for (const statement of statements) {
      try {
        await promisePool.query(statement);
      } catch (error) {
        // Ignorar errores de "already exists" o "duplicate"
        if (!error.message.includes('already exists') && 
            !error.message.includes('Duplicate') &&
            !error.message.includes('1060') && // Duplicate column
            !error.message.includes('1050')) { // Duplicate table
          console.error('❌ Error en statement:', error.message);
          console.error('Statement:', statement.substring(0, 100) + '...');
          throw error;
        }
      }
    }
    console.log('✅ init.sql ejecutado correctamente');

    // 2. Ejecutar migration_ficha_medica.sql
    console.log('📄 Running migration_ficha_medica.sql...');
    const migrationSQL = fs.readFileSync(
      path.join(__dirname, 'migration_ficha_medica.sql'),
      'utf8'
    );
    
    const migrationStatements = migrationSQL
      .split(';')
      .map((stmt) =>
        stmt
          .split('\n')
          .filter((line) => !line.trim().startsWith('--'))
          .join('\n')
          .trim()
      )
      .filter((stmt) => stmt.length > 0);

    for (const statement of migrationStatements) {
      try {
        await promisePool.query(statement);
      } catch (error) {
        if (!error.message.includes('already exists') && 
            !error.message.includes('Duplicate') &&
            !error.message.includes('1060') &&
            !error.message.includes('1050')) {
          console.error('❌ Error en migration:', error.message);
          throw error;
        }
      }
    }
    console.log('✅ migration_ficha_medica.sql ejecutado correctamente');

    console.log('✅ Migraciones completadas exitosamente!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en migraciones:', error);
    process.exit(1);
  }
};

runMigrations();