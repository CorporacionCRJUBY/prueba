/**
 * ============================================
 * MIDDLEWARE: VALIDACIÓN
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { validationResult } from 'express-validator';

/**
 * Middleware para validar resultados de express-validator
 */
export const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Error de validación',
            errors: errors.array().map((err) => ({
                field: err.path,
                message: err.msg,
                value: err.value,
            })),
        });
    }
    next();
};

/**
 * Middleware para validar ID en parámetros de ruta
 */
export const validateId = (req, res, next) => {
    const { id } = req.params;
    if (!id || isNaN(id) || parseInt(id) < 1) {
        return res.status(400).json({
            success: false,
            message: 'ID inválido',
        });
    }
    next();
};

/**
 * Middleware para validar ID de estudiante en parámetros de ruta
 */
export const validateEstudianteId = (req, res, next) => {
    const { estudianteId } = req.params;
    if (!estudianteId || isNaN(estudianteId) || parseInt(estudianteId) < 1) {
        return res.status(400).json({
            success: false,
            message: 'ID de estudiante inválido',
        });
    }
    next();
};

export default { validate, validateId, validateEstudianteId };