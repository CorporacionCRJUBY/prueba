/**
 * ============================================
 * RUTAS DE USUARIOS
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import * as usuarioController from '../controllers/usuarioController.js';
import { auth, authorize } from '../middleware/auth.js';
import { validateRegister, validateId } from '../utils/validators.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// ============================================================
// TODAS LAS RUTAS REQUIEREN AUTENTICACIÓN Y ROL SUPER_ADMIN
// ============================================================
router.use(auth, authorize('SUPER_ADMIN'));

// ============================================================
// RUTAS GET
// ============================================================
router.get('/', usuarioController.getAll);
router.get('/:id', validateId, usuarioController.getById);

// ============================================================
// RUTAS POST
// ============================================================
router.post(
    '/',
    validateRegister,
    validate,
    usuarioController.create
);

// ============================================================
// RUTAS PUT
// ============================================================
router.put(
    '/:id',
    validateId,
    usuarioController.update
);

// ============================================================
// RUTAS PATCH
// ============================================================
router.patch(
    '/:id/estado',
    validateId,
    usuarioController.setActivo
);

export default router;