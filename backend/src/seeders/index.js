/**
 * ============================================
 * SEEDERS — Población de datos demo
 * ============================================
 * Inserta datos de demostración en la base de datos
 * (usuarios, estudiantes, docentes, cursos, etc.)
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';
import bcrypt from 'bcryptjs';

const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seed...');
    console.log('📊 Seeding data for ERP Colegio Demo');

    // 1. Usuario Admin
    const hashedPassword = await bcrypt.hash('Admin123!', 10);
    
    await promisePool.query(
      `INSERT IGNORE INTO usuarios (username, email, password, nombres, apellidos, rol) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['admin', 'admin@colegio.edu', hashedPassword, 'Administrador', 'Sistema', 'SUPER_ADMIN']
    );
    console.log('✅ Admin user created');

    // 2. Usuario Demo
    await promisePool.query(
      `INSERT IGNORE INTO usuarios (username, email, password, nombres, apellidos, rol) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['demo', 'demo@colegio.edu', hashedPassword, 'Usuario', 'Demo', 'ADMIN']
    );
    console.log('✅ Demo user created');

    // 3. Grados
    const grados = [
      ['1P', '1° Primaria', 'Primaria', 1],
      ['2P', '2° Primaria', 'Primaria', 2],
      ['3P', '3° Primaria', 'Primaria', 3],
      ['4P', '4° Primaria', 'Primaria', 4],
      ['5P', '5° Primaria', 'Primaria', 5],
      ['6P', '6° Primaria', 'Primaria', 6],
      ['1S', '1° Secundaria', 'Secundaria', 7],
      ['2S', '2° Secundaria', 'Secundaria', 8],
      ['3S', '3° Secundaria', 'Secundaria', 9],
      ['4S', '4° Secundaria', 'Secundaria', 10],
      ['5S', '5° Secundaria', 'Secundaria', 11]
    ];

    for (const grado of grados) {
      await promisePool.query(
        `INSERT IGNORE INTO grados (codigo, nombre, nivel, orden) VALUES (?, ?, ?, ?)`,
        grado
      );
    }
    console.log('✅ Grados created');

    // 4. Secciones
    const secciones = [
      ['1P-A', '1° Primaria A', 'A', 1],
      ['1P-B', '1° Primaria B', 'B', 1],
      ['2P-A', '2° Primaria A', 'A', 2],
      ['3P-A', '3° Primaria A', 'A', 3],
      ['4P-A', '4° Primaria A', 'A', 4],
      ['5P-A', '5° Primaria A', 'A', 5],
      ['6P-A', '6° Primaria A', 'A', 6]
    ];

    for (const seccion of secciones) {
      await promisePool.query(
        `INSERT IGNORE INTO secciones (codigo, nombre, letra, grado_id) VALUES (?, ?, ?, ?)`,
        seccion
      );
    }
    console.log('✅ Secciones created');

    // 5. Docentes
    const docentes = [
      ['DOC-001', 'María Elena', 'García Sánchez', '40123001', 'Matemáticas', 'mgarcia@colegio.edu'],
      ['DOC-002', 'Juan Carlos', 'Rodríguez Pérez', '40123002', 'Comunicación', 'jrodriguez@colegio.edu'],
      ['DOC-003', 'Ana María', 'Torres Flores', '40123003', 'Ciencia', 'atorres@colegio.edu'],
      ['DOC-004', 'Luis Alberto', 'Ramírez López', '40123004', 'Historia', 'lramirez@colegio.edu'],
      ['DOC-005', 'Carmen Rosa', 'Martínez Gómez', '40123005', 'Inglés', 'cmartinez@colegio.edu']
    ];

    for (const docente of docentes) {
      await promisePool.query(
        `INSERT IGNORE INTO docentes (codigo, nombres, apellidos, numero_documento, especialidad, email) VALUES (?, ?, ?, ?, ?, ?)`,
        docente
      );
    }
    console.log('✅ Docentes created');

    // 6. Estudiantes
    const estudiantes = [
      ['EST-001', 'Juan Carlos', 'Pérez Gómez', '2015-05-15', '12345678', 2, 3],
      ['EST-002', 'María Fernanda', 'González Torres', '2015-08-20', '87654321', 2, 3],
      ['EST-003', 'Luis Miguel', 'Ramírez Flores', '2014-11-10', '23456789', 3, 4],
      ['EST-004', 'Ana Lucía', 'Martínez López', '2014-03-25', '98765432', 3, 4],
      ['EST-005', 'Carlos Alberto', 'Sánchez Ruiz', '2016-07-12', '34567890', 1, 1]
    ];

    for (const estudiante of estudiantes) {
      await promisePool.query(
        `INSERT IGNORE INTO estudiantes 
         (codigo, nombres, apellidos, fecha_nacimiento, numero_documento, grado_id, seccion_id) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        estudiante
      );
    }
    console.log('✅ Estudiantes created');

    // 7. Cursos
    const cursos = [
      ['MAT-1P', 'Matemática', 5, 1, 1],
      ['COM-1P', 'Comunicación', 5, 1, 2],
      ['CIE-1P', 'Ciencia', 4, 1, 3],
      ['MAT-2P', 'Matemática', 5, 2, 1],
      ['COM-2P', 'Comunicación', 5, 2, 2],
      ['CIE-2P', 'Ciencia', 4, 2, 3]
    ];

    for (const curso of cursos) {
      await promisePool.query(
        `INSERT IGNORE INTO cursos (codigo, nombre, horas_semanales, grado_id, docente_id) VALUES (?, ?, ?, ?, ?)`,
        curso
      );
    }
    console.log('✅ Cursos created');

    // 8. Evaluaciones
    const evaluaciones = [
      ['EV-001', 'Evaluación Diagnóstica', 1, 'DIAGNOSTICA', 1.0, 'PUBLICADA'],
      ['EV-002', 'Examen Parcial', 1, 'PRACTICA', 2.0, 'PUBLICADA'],
      ['EV-003', 'Evaluación Formativa', 2, 'FORMATIVA', 1.5, 'PUBLICADA'],
      ['EV-004', 'Examen Final', 1, 'PRACTICA', 3.0, 'PENDIENTE']
    ];

    for (const evaluacion of evaluaciones) {
      await promisePool.query(
        `INSERT IGNORE INTO evaluaciones 
         (codigo, nombre, curso_id, tipo, ponderacion, estado) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        evaluacion
      );
    }
    console.log('✅ Evaluaciones created');

    // 9. Notas
    const notas = [
      [1, 1, 16.5],
      [1, 2, 15.0],
      [2, 1, 17.0],
      [2, 2, 18.5],
      [3, 1, 14.0],
      [4, 1, 19.0],
      [5, 1, 13.5]
    ];

    for (const nota of notas) {
      await promisePool.query(
        `INSERT IGNORE INTO notas (estudiante_id, evaluacion_id, nota) VALUES (?, ?, ?)`,
        nota
      );
    }
    console.log('✅ Notas created');

    // 10. Asistencias
    const hoy = new Date().toISOString().split('T')[0];
    const ayer = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    const asistencias = [
      [1, 1, hoy, 'P'],
      [2, 1, hoy, 'P'],
      [3, 1, hoy, 'P'],
      [4, 1, hoy, 'P'],
      [5, 1, hoy, 'T'],
      [1, 2, ayer, 'P'],
      [2, 2, ayer, 'J'],
      [3, 2, ayer, 'P'],
      [4, 2, ayer, 'P'],
      [5, 2, ayer, 'P']
    ];

    for (const asistencia of asistencias) {
      await promisePool.query(
        `INSERT IGNORE INTO asistencias (estudiante_id, curso_id, fecha, tipo) VALUES (?, ?, ?, ?)`,
        asistencia
      );
    }
    console.log('✅ Asistencias created');

    // 11. Pensiones
    const pensiones = [
      [1, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE'],
      [2, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE'],
      [3, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE'],
      [4, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE'],
      [5, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE']
    ];

    for (const pension of pensiones) {
      await promisePool.query(
        `INSERT IGNORE INTO pensiones 
         (estudiante_id, mes, monto, fecha_vencimiento, estado) 
         VALUES (?, ?, ?, ?, ?)`,
        pension
      );
    }
    console.log('✅ Pensiones created');

    // 12. Cuotas
    const cuotas = [
      [1, 1, '2025-03-05', 50.00],
      [1, 2, '2025-04-05', 50.00],
      [1, 3, '2025-05-05', 50.00],
      [2, 1, '2025-03-05', 50.00],
      [2, 2, '2025-04-05', 50.00],
      [3, 1, '2025-03-05', 50.00],
      [4, 1, '2025-03-05', 50.00],
      [5, 1, '2025-03-05', 50.00]
    ];

    for (const cuota of cuotas) {
      await promisePool.query(
        `INSERT IGNORE INTO cuotas 
         (pension_id, numero_cuota, fecha_vencimiento, monto) 
         VALUES (?, ?, ?, ?)`,
        cuota
      );
    }
    console.log('✅ Cuotas created');

    // 13. Pagos
    const pagos = [
      [1, 1, '2025-03-01', 50.00],
      [1, 2, '2025-04-01', 50.00],
      [2, 4, '2025-03-02', 50.00],
      [3, 6, '2025-03-03', 50.00],
      [4, 7, '2025-03-04', 50.00]
    ];

    for (const pago of pagos) {
      await promisePool.query(
        `INSERT IGNORE INTO pagos (estudiante_id, cuota_id, fecha_pago, monto) VALUES (?, ?, ?, ?)`,
        pago
      );
    }
    console.log('✅ Pagos created');

    console.log('✅ Database seeded successfully!');
    console.log('🌱 Seed completed successfully!');
    console.log('');
    console.log('🔑 Credenciales de acceso:');
    console.log('   Usuario: admin');
    console.log('   Contraseña: Admin123!');
    console.log('');
    console.log('   Usuario: demo');
    console.log('   Contraseña: Admin123!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
};

// Ejecutar seed
seedDatabase();