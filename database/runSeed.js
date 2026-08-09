// database/runSeed.js
import { promisePool } from '../backend/src/config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const runSeed = async () => {
  try {
    console.log('🌱 Running database seed...');
    console.log('📁 Current directory:', __dirname);

    // Verificar si ya hay datos
    const [existingUsers] = await promisePool.query(
      'SELECT COUNT(*) as count FROM usuarios'
    );

    if (existingUsers[0].count > 0) {
      console.log('⚠️ La base de datos ya tiene datos. ¿Deseas continuar? (y/n)');
      // En modo no interactivo, preguntar o saltar
      const force = process.argv.includes('--force');
      if (!force) {
        console.log('❌ Seed cancelado. Usa --force para sobrescribir.');
        process.exit(0);
      }
      console.log('🗑️ Eliminando datos existentes...');
      
      // Eliminar datos en orden (respetando FK)
      await promisePool.query('SET FOREIGN_KEY_CHECKS = 0');
      await promisePool.query('TRUNCATE TABLE pagos');
      await promisePool.query('TRUNCATE TABLE cuotas');
      await promisePool.query('TRUNCATE TABLE pensiones');
      await promisePool.query('TRUNCATE TABLE asistencias');
      await promisePool.query('TRUNCATE TABLE notas');
      await promisePool.query('TRUNCATE TABLE evaluaciones');
      await promisePool.query('TRUNCATE TABLE cursos');
      await promisePool.query('TRUNCATE TABLE estudiantes');
      await promisePool.query('TRUNCATE TABLE docentes');
      await promisePool.query('TRUNCATE TABLE secciones');
      await promisePool.query('TRUNCATE TABLE grados');
      await promisePool.query('TRUNCATE TABLE usuarios');
      await promisePool.query('SET FOREIGN_KEY_CHECKS = 1');
      console.log('✅ Datos eliminados');
    }

    // Leer y ejecutar seed.sql
    console.log('📄 Running seed.sql...');
    const seedSQL = fs.readFileSync(
      path.join(__dirname, 'seed.sql'),
      'utf8'
    );
    
    // Dividir en statements individuales
    const statements = seedSQL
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
        if (!error.message.includes('Duplicate') && 
            !error.message.includes('already exists') &&
            !error.message.includes('1062')) { // Duplicate entry
          console.error('❌ Error en statement:', error.message);
          console.error('Statement:', statement.substring(0, 100) + '...');
          throw error;
        }
      }
    }
    console.log('✅ seed.sql ejecutado correctamente');

    console.log('✅ Seed completado exitosamente!');
    console.log('');
    console.log('🔑 Credenciales de acceso:');
    console.log('   Usuario: admin');
    console.log('   Contraseña: Admin123!');
    console.log('');
    console.log('   Usuario: demo');
    console.log('   Contraseña: Admin123!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en seed:', error);
    process.exit(1);
  }
};

runSeed();