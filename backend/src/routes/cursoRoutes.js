/**
 * ============================================
 * RUTAS DE CURSOS
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import * as cursoController from '../controllers/cursoController.js';
import { auth, authorize } from '../middleware/auth.js';
import { validateCurso, validateId } from '../utils/validators.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// ============================================================
// RUTAS GET
// ============================================================
router.get('/', auth, cursoController.getAll);
router.get('/:id/estudiantes', auth, validateId, cursoController.getEstudiantes);
router.get('/:id', auth, validateId, cursoController.getById);

// ============================================================
// RUTAS POST
// ============================================================
router.post(
    '/',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR'),
    validateCurso,
    validate,
    cursoController.create
);

// ============================================================
// RUTAS PUT
// ============================================================
router.put(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR'),
    validateId,
    cursoController.update
);

// ============================================================
// RUTAS DELETE
// ============================================================
router.delete(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    validateId,
    cursoController.deleteCurso
);

export default router;