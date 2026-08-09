/**
 * ============================================
 * RUTAS DE FICHA MÉDICA
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import * as fichaMedicaController from '../controllers/fichaMedicaController.js';
import { auth, authorize } from '../middleware/auth.js';
import { validateEstudianteId } from '../middleware/validation.js';

const router = express.Router();

// ============================================================
// RUTAS GET
// ============================================================
router.get(
    '/:estudianteId',
    auth,
    validateEstudianteId,
    fichaMedicaController.getByEstudiante
);

// ============================================================
// RUTAS POST / PUT
// ============================================================
router.put(
    '/:estudianteId',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA'),
    validateEstudianteId,
    fichaMedicaController.upsert
);

// ============================================================
// RUTAS DELETE
// ============================================================
router.delete(
    '/:estudianteId',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    validateEstudianteId,
    fichaMedicaController.deleteFichaMedica
);

export default router;