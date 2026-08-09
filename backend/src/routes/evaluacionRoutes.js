/**
 * ============================================
 * RUTAS DE EVALUACIONES
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import * as evaluacionController from '../controllers/evaluacionController.js';
import { auth, authorize } from '../middleware/auth.js';
import { validateEvaluacion, validateId } from '../utils/validators.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// ============================================================
// RUTAS GET
// ============================================================
router.get('/', auth, evaluacionController.getAll);
router.get('/:id/notas', auth, validateId, evaluacionController.getNotas);
router.get('/:id', auth, validateId, evaluacionController.getById);

// ============================================================
// RUTAS POST
// ============================================================
router.post(
    '/',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE'),
    validateEvaluacion,
    validate,
    evaluacionController.create
);

// ============================================================
// RUTAS PUT
// ============================================================
router.put(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE'),
    validateId,
    evaluacionController.update
);

router.post(
    '/:id/notas',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE'),
    validateId,
    evaluacionController.registrarNotas
);

router.post(
    '/:id/publicar',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE'),
    validateId,
    evaluacionController.publicar
);

// ============================================================
// RUTAS DELETE
// ============================================================
router.delete(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    validateId,
    evaluacionController.deleteEvaluacion
);

export default router;