/**
 * ============================================
 * RUTAS DE PAGOS
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import * as pagoController from '../controllers/pagoController.js';
import { auth, authorize } from '../middleware/auth.js';
import { validatePago, validateId } from '../utils/validators.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// ============================================================
// RUTAS GET
// ============================================================
router.get('/', auth, pagoController.getAll);
router.get('/stats', auth, pagoController.getStats);
router.get('/:id', auth, validateId, pagoController.getById);

// ============================================================
// RUTAS POST
// ============================================================
router.post(
    '/',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'FINANZAS', 'SECRETARIA'),
    validatePago,
    validate,
    pagoController.create
);

// ============================================================
// RUTAS PUT
// ============================================================
router.put(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'FINANZAS'),
    validateId,
    pagoController.update
);

// ============================================================
// RUTAS DELETE
// ============================================================
router.delete(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    validateId,
    pagoController.deletePago
);

export default router;