/**
 * ============================================
 * RUTAS DE ASISTENCIA
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import * as asistenciaController from '../controllers/asistenciaController.js';
import { auth, authorize } from '../middleware/auth.js';
import { validateAsistencia, validateId } from '../utils/validators.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// ============================================================
// RUTAS GET
// ============================================================
router.get('/', auth, asistenciaController.getAll);
router.get('/stats', auth, asistenciaController.getStats);
router.get('/:id', auth, validateId, asistenciaController.getById);

// ============================================================
// RUTAS POST
// ============================================================
router.post(
    '/',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE'),
    validateAsistencia,
    validate,
    asistenciaController.create
);

router.post(
    '/masivo',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE'),
    asistenciaController.registerMassive
);

// ============================================================
// RUTAS PUT
// ============================================================
router.put(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE'),
    validateId,
    asistenciaController.update
);

router.put(
    '/:id/bloqueo',
    auth,
    authorize('SUPER_ADMIN'),
    validateId,
    asistenciaController.toggleBloqueo
);

// ============================================================
// RUTAS DELETE
// ============================================================
router.delete(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE'),
    validateId,
    asistenciaController.deleteAsistencia
);

export default router;