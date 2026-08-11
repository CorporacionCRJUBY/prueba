/**
 * ============================================
 * RUTAS DE REPORTES
 * ============================================
 * Acceso exclusivo: SUPER_ADMIN y ADMIN
 */

import express from 'express';
import * as reporteController from '../controllers/reporteController.js';
import { auth, authorize } from '../middleware/auth.js';

const router = express.Router();

// Todas las rutas requieren auth + rol SUPER_ADMIN o ADMIN
router.use(auth, authorize('SUPER_ADMIN', 'ADMIN'));

// Reporte financiero
router.get('/financiero', reporteController.getReporteFinanciero);

// Reporte de asistencia
router.get('/asistencia', reporteController.getReporteAsistencia);

// Planilla de asistencia (formato mensual estilo Excel)
router.get('/planilla', reporteController.getPlanillaAsistencia);

export default router;
