/**
 * ============================================
 * RUTAS DE DASHBOARD
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import * as dashboardController from '../controllers/dashboardController.js';
import { auth, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get(
    '/general',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR'),
    dashboardController.getGeneral
);

router.get(
    '/academic',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR'),
    dashboardController.getAcademic
);

router.get(
    '/financial',
    auth,
    authorize('SUPER_ADMIN', 'ADMIN', 'FINANZAS'),
    dashboardController.getFinancial
);

export default router;