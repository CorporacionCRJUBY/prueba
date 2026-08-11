/**
 * Horario General Routes
 */
import { Router } from 'express';
import { getAll, getById, create, update, remove, getByDocente } from '../controllers/horarioGeneralController.js';
import { auth, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', auth, getAll);
router.get('/docente/:docenteId', auth, getByDocente);
router.get('/:id', auth, getById);
router.post('/', auth, authorize('SUPER_ADMIN', 'ADMIN', 'COORDINADOR'), create);
router.put('/:id', auth, authorize('SUPER_ADMIN', 'ADMIN', 'COORDINADOR'), update);
router.delete('/:id', auth, authorize('SUPER_ADMIN', 'ADMIN'), remove);

export default router;
