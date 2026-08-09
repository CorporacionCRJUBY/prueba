/**
 * ============================================
 * RUTAS DE PENSIONES
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import * as pensionController from '../controllers/pensionController.js';
import { auth, authorize } from '../middleware/auth.js';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// ============================================================
// VALIDACIONES
// ============================================================
const validatePensionCreate = [
    body('estudiante_id')
        .notEmpty()
        .withMessage('El ID del estudiante es requerido')
        .isInt()
        .withMessage('ID de estudiante inválido')
        .toInt(),
    body('mes')
        .notEmpty()
        .withMessage('El mes es requerido')
        .matches(/^\d{4}-\d{2}-\d{2}$/)
        .withMessage('Formato de fecha inválido (YYYY-MM-DD)'),
    body('monto')
        .notEmpty()
        .withMessage('El monto es requerido')
        .isFloat({ min: 0.01 })
        .withMessage('El monto debe ser mayor a 0')
        .toFloat(),
];

const validatePensionUpdate = [
    param('id')
        .isInt()
        .withMessage('ID de pensión inválido')
        .toInt(),
    body('monto')
        .optional()
        .isFloat({ min: 0.01 })
        .withMessage('El monto debe ser mayor a 0')
        .toFloat(),
    body('estado')
        .optional()
        .isIn(['PENDIENTE', 'PAGADA', 'VENCIDA'])
        .withMessage('Estado inválido'),
];

const validateGenerarCuotas = [
    param('id')
        .isInt()
        .withMessage('ID de pensión inválido')
        .toInt(),
    body('numero_cuotas')
        .optional()
        .isInt({ min: 1, max: 12 })
        .withMessage('Número de cuotas debe ser entre 1 y 12')
        .toInt(),
];

// ============================================================
// RUTAS GET
// ============================================================
router.get('/', auth, pensionController.getAll);
router.get('/estadisticas', auth, pensionController.getEstadisticas);
router.get('/resumen', auth, pensionController.getResumen);

router.get(
    '/:id',
    auth,
    param('id').isInt().withMessage('ID inválido').toInt(),
    pensionController.getById
);

router.get(
    '/:id/cuotas',
    auth,
    param('id').isInt().withMessage('ID inválido').toInt(),
    pensionController.getCuotas
);

// ============================================================
// RUTAS POST
// ============================================================
router.post(
    '/',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'FINANZAS'),
    validatePensionCreate,
    validate,
    pensionController.create
);

router.post(
    '/:id/generar-cuotas',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'FINANZAS'),
    validateGenerarCuotas,
    validate,
    pensionController.generarCuotas
);

// ============================================================
// RUTAS PUT
// ============================================================
router.put(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'FINANZAS'),
    validatePensionUpdate,
    validate,
    pensionController.update
);

// ============================================================
// RUTAS DELETE
// ============================================================
router.delete(
    '/:id',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    param('id').isInt().withMessage('ID inválido').toInt(),
    pensionController.deletePension
);

export default router;