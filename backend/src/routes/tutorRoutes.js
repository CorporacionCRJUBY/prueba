/**
 * ============================================
 * RUTAS DE TUTORES / BUSCADOR DE TUTORES
 * ============================================
 * Acceso: SUPER_ADMIN, ADMIN, SECRETARIA, DOCENTE
 */

import express from 'express';
import * as tutorController from '../controllers/tutorController.js';
import { auth, authorize } from '../middleware/auth.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(auth, authorize('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA', 'DOCENTE'));

// Buscar tutores por término
router.get('/search', tutorController.searchTutores);

// Obtener tarjeta virtual del tutor por cédula (número de documento)
router.get('/cedula/:documento', tutorController.getTutorByCedula);

// Listar todos los tutores
router.get('/', tutorController.getAllTutores);

export default router;
