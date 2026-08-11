/**
 * ============================================
 * RUTAS DE DOCENTES
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import * as docenteController from '../controllers/docenteController.js';
import { auth, authorize } from '../middleware/auth.js';
import { validateDocente, validateId } from '../utils/validators.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// ============================================================
// RUTAS GET
// ============================================================
router.get(
    '/',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR'),
    docenteController.getAll
);

router.get(
    '/stats',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR'),
    docenteController.getStats
);

router.get(
    '/siguiente-codigo',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    docenteController.getSiguienteCodigo
);

router.get(
    '/:id/cursos',
    auth,
    validateId,
    docenteController.getCursos
);

router.get(
    '/:id/perfil',
    auth,
    validateId,
    docenteController.getProfile
);

router.get(
    '/:id/asistencias',
    auth,
    validateId,
    docenteController.getAsistencias
);

router.get(
    '/:id',
    auth,
    validateId,
    docenteController.getById
);

// ============================================================
// RUTAS PUT (foto)
// ============================================================
router.put(
    '/:id/foto',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    validateId,
    docenteController.uploadFoto
);

// ============================================================
// RUTAS POST
// ============================================================
router.post(
    '/',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    validateDocente,
    validate,
    docenteController.create
);

// ============================================================
// RUTAS PUT
// ============================================================
router.put(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    validateId,
    docenteController.update
);

// ============================================================
// RUTAS DELETE
// ============================================================
router.delete(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    validateId,
    docenteController.deleteDocente
);

export default router;