/**
 * Sucursal Routes
 */
import { Router } from 'express';
import { getAll, getById, create, update, remove, getStats } from '../controllers/sucursalController.js';
import { auth, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', auth, getAll);
router.get('/stats', auth, getStats);
router.get('/:id', auth, getById);
router.post('/', auth, authorize('SUPER_ADMIN', 'ADMIN'), create);
router.put('/:id', auth, authorize('SUPER_ADMIN', 'ADMIN'), update);
router.delete('/:id', auth, authorize('SUPER_ADMIN'), remove);

export default router;
