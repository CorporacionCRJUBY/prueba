/**
 * ============================================
 * RUTAS DE ESTUDIANTES
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import * as estudianteController from '../controllers/estudianteController.js';
import * as horarioController from '../controllers/horarioController.js';
import { auth, authorize } from '../middleware/auth.js';
import { validateEstudiante, validateId } from '../utils/validators.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// ============================================================
// RUTAS GET
// ============================================================
router.get(
    '/',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA'),
    estudianteController.getAll
);

router.get(
    '/stats',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR'),
    estudianteController.getStats
);

router.get(
    '/siguiente-codigo',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'SECRETARIA'),
    estudianteController.getSiguienteCodigo
);

router.get(
    '/:id/expediente',
    auth,
    validateId,
    estudianteController.getExpediente
);

router.get(
    '/:id',
    auth,
    validateId,
    estudianteController.getById
);

// ============================================================
// RUTAS POST
// ============================================================
router.post(
    '/',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'SECRETARIA'),
    validateEstudiante,
    validate,
    estudianteController.create
);

// ============================================================
// RUTAS PUT
// ============================================================
router.put(
    '/:id/foto',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'SECRETARIA'),
    validateId,
    estudianteController.uploadFoto
);

router.put(
    '/:id/encargado-foto',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'SECRETARIA'),
    validateId,
    estudianteController.uploadEncargadoFoto
);

router.put(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'SECRETARIA'),
    validateId,
    estudianteController.update
);

// ============================================================
// RUTAS DELETE
// ============================================================
router.delete(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    validateId,
    estudianteController.deleteEstudiante
);

// ============================================================
// RUTAS DE HORARIOS (anidadas bajo estudiantes)
// ============================================================
router.get(
    '/:estudianteId/horarios',
    auth,
    horarioController.getByEstudiante
);

router.get(
    '/:estudianteId/horarios/:id',
    auth,
    horarioController.getById
);

router.post(
    '/:estudianteId/horarios',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA', 'DOCENTE'),
    horarioController.create
);

router.put(
    '/:estudianteId/horarios/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA', 'DOCENTE'),
    horarioController.update
);

router.delete(
    '/:estudianteId/horarios/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    horarioController.deleteHorario
);

export default router;