/**
 * ============================================
 * RUTAS - INDEX
 * ============================================
 * Punto de entrada para todas las rutas de la API
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import authRoutes from './authRoutes.js';
import usuarioRoutes from './usuarioRoutes.js';
import estudianteRoutes from './estudianteRoutes.js';
import docenteRoutes from './docenteRoutes.js';
import cursoRoutes from './cursoRoutes.js';
import evaluacionRoutes from './evaluacionRoutes.js';
import asistenciaRoutes from './asistenciaRoutes.js';
import pensionRoutes from './pensionRoutes.js';
import pagoRoutes from './pagoRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import fichaMedicaRoutes from './fichaMedicaRoutes.js';
import sucursalRoutes from './sucursalRoutes.js';
import horarioGeneralRoutes from './horarioGeneralRoutes.js';
import reporteRoutes from './reporteRoutes.js';
import tutorRoutes from './tutorRoutes.js';

const router = express.Router();

// ============================================================
// RUTAS DE LA API
// ============================================================
router.use('/auth', authRoutes);
router.use('/usuarios', usuarioRoutes);
router.use('/estudiantes', estudianteRoutes);
router.use('/docentes', docenteRoutes);
router.use('/cursos', cursoRoutes);
router.use('/evaluaciones', evaluacionRoutes);
router.use('/asistencias', asistenciaRoutes);
router.use('/pensiones', pensionRoutes);
router.use('/pagos', pagoRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/fichas-medicas', fichaMedicaRoutes);
router.use('/sucursales', sucursalRoutes);
router.use('/horarios-generales', horarioGeneralRoutes);
router.use('/reportes', reporteRoutes);
router.use('/tutores', tutorRoutes);

// ============================================================
// HEALTH CHECK
// ============================================================
router.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});

export default router;