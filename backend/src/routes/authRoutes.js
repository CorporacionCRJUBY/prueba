/**
 * ============================================
 * RUTAS DE AUTENTICACIÓN
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import * as authController from '../controllers/authController.js';
import { auth, authorize } from '../middleware/auth.js';
import { validateLogin, validateRegister } from '../utils/validators.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// ============================================================
// RUTAS PÚBLICAS
// ============================================================
router.post('/login', validateLogin, validate, authController.login);

// ============================================================
// RUTAS PROTEGIDAS
// ============================================================
router.post(
    '/register',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN'),
    validateRegister,
    validate,
    authController.register
);

router.get('/me', auth, authController.me);
router.put('/profile', auth, authController.updateProfile);
router.post('/change-password', auth, authController.changePassword);
router.post('/logout', auth, authController.logout);

export default router;