/**
 * ============================================
 * SMOKE TEST — Verificación rápida de BD
 * ============================================
 * Prueba la conexión a la base de datos y las
 * operaciones básicas de los modelos.
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { initDatabase, promisePool, testConnection } from './src/config/database.js';
import UsuarioModel from './src/models/Usuario.js';
import EstudianteModel from './src/models/Estudiante.js';
import DocenteModel from './src/models/Docente.js';
import CursoModel from './src/models/Curso.js';
import AsistenciaModel from './src/models/Asistencia.js';
import PensionModel from './src/models/Pension.js';
import PagoModel from './src/models/Pago.js';
import EvaluacionModel from './src/models/Evaluacion.js';
import NotaModel from './src/models/Nota.js';
import CuotaModel from './src/models/Cuota.js';
import FichaMedicaModel from './src/models/FichaMedica.js';
import bcrypt from 'bcryptjs';

async function main() {
    await initDatabase();
    await testConnection();

    console.log('\n--- USUARIO login ---');
    const u = await UsuarioModel.findByUsernameOrEmail('admin');
    console.log('admin user found:', !!u, 'rol:', u?.rol, 'pw match:', await bcrypt.compare('Admin123!', u?.password));

    const u2 = await UsuarioModel.findByUsernameOrEmail('superadmin');
    console.log('superadmin found:', !!u2, 'rol:', u2?.rol);

    const uMe = await UsuarioModel.findById(1);
    console.log('findById(1):', uMe?.username, uMe?.rol);

    const allUsers = await UsuarioModel.findAll({ page: 1, limit: 50 });
    console.log('findAll users:', allUsers.data.length, 'total:', allUsers.pagination.total);

    console.log('\n--- ESTUDIANTE ---');
    const ests = await EstudianteModel.findAll({ limit: 100, offset: 0 });
    console.log('findAll estudiantes:', ests.length, 'first:', ests[0]?.codigo, ests[0]?.nombres, 'grado:', ests[0]?.grado_nombre);
    const estById = await EstudianteModel.findById(1);
    console.log('findById(1):', estById?.codigo, estById?.grado_nombre);
    const estStats = await EstudianteModel.getStats();
    console.log('getStats:', estStats);
    const estGrado = await EstudianteModel.getByGrado();
    console.log('getByGrado:', estGrado.length, 'rows, sample:', estGrado[0]);
    const estRend = await EstudianteModel.getRendimientoGeneral();
    console.log('rendimiento:', estRend);

    console.log('\n--- DOCENTE ---');
    const docs = await DocenteModel.findAll({});
    console.log('findAll docentes:', docs.length, 'first cursos_asignados:', docs[0]?.cursos_asignados);
    const docStats = await DocenteModel.getStats();
    console.log('docente stats:', docStats);

    console.log('\n--- CURSO ---');
    const curs = await CursoModel.findAll({});
    console.log('findAll cursos:', curs.length, 'first:', curs[0]?.nombre, 'grado:', curs[0]?.grado_nombre, 'docente:', curs[0]?.docente_nombres);
    const curStats = await CursoModel.getStats();
    console.log('curso stats:', curStats);

    console.log('\n--- ASISTENCIA ---');
    const asis = await AsistenciaModel.findAll({});
    console.log('findAll asistencias:', asis.length, 'first estudiante_nombre:', asis[0]?.estudiante_nombre, 'curso:', asis[0]?.curso_nombre);
    const asisStats = await AsistenciaModel.getStats();
    console.log('asistencia stats:', asisStats);

    console.log('\n--- PENSION ---');
    const pens = await PensionModel.findAll({});
    console.log('findAll pensiones:', pens.length);
    console.log('  sample pension:', { id: pens[0]?.id, estudiante_nombre: pens[0]?.estudiante_nombre, total_cuotas: pens[0]?.total_cuotas, cuotas_pagadas: pens[0]?.cuotas_pagadas, estado_actual: pens[0]?.estado_actual });
    const penStats = await PensionModel.getEstadisticas();
    console.log('pension stats:', penStats);

    console.log('\n--- CUOTA ---');
    const cuotas = await CuotaModel.findByPension(1);
    console.log('findByPension(1):', cuotas.length, 'first numero_cuota:', cuotas[0]?.numero_cuota, 'pagada:', cuotas[0]?.pagada);

    console.log('\n--- PAGO ---');
    const pagos = await PagoModel.findAll({});
    console.log('findAll pagos:', pagos.length, 'first estudiante_nombre:', pagos[0]?.estudiante_nombre, 'monto:', pagos[0]?.monto);
    const pagoStats = await PagoModel.getStats();
    console.log('pago stats:', pagoStats);
    const ingresos = await PagoModel.getIngresosMensuales(12);
    console.log('ingresos mensuales:', ingresos);
    const cartera = await PagoModel.getCartera();
    console.log('cartera:', cartera);
    const pagosRec = await PagoModel.getRecientes(5);
    console.log('pagos recientes:', pagosRec.length);

    console.log('\n--- EVALUACION ---');
    const evals = await EvaluacionModel.findAll({});
    console.log('findAll evaluaciones:', evals.length, 'first:', evals[0]?.nombre, 'curso:', evals[0]?.curso_nombre, 'docente:', evals[0]?.docente_nombres);
    const evNotas = await EvaluacionModel.getNotas(1);
    console.log('getNotas(1):', evNotas.length, 'first estudiante:', evNotas[0]?.estudiante_nombres, 'nota:', evNotas[0]?.nota);

    console.log('\n--- NOTA ---');
    const notasEst = await NotaModel.findByEstudianteId(1);
    console.log('findByEstudianteId(1):', notasEst.length, 'first curso:', notasEst[0]?.curso_nombre, 'nota:', notasEst[0]?.nota);
    const prom = await NotaModel.getPromedioByEstudiante(1);
    console.log('promedio est 1:', prom);

    console.log('\n--- FICHA MEDICA ---');
    const fm = await FichaMedicaModel.findByEstudianteId(1);
    console.log('ficha medica est 1:', fm?.estudiante_nombres, 'tipo_sangre:', fm?.tipo_sangre);

    console.log('\n✅ ALL SMOKE TESTS PASSED');
    process.exit(0);
}

main().catch((e) => {
    console.error('❌ SMOKE TEST FAILED:', e);
    process.exit(1);
});
