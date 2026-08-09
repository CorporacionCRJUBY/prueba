/**
 * ============================================
 * VALIDADORES
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { body, param } from 'express-validator';

// ============================================================
// ESTUDIANTE
// ============================================================
export const validateEstudiante = [
    body('codigo').optional().isString().trim().escape(),
    body('nombres').notEmpty().withMessage('Los nombres son requeridos').isString().trim().escape(),
    body('apellidos').notEmpty().withMessage('Los apellidos son requeridos').isString().trim().escape(),
    body('fecha_nacimiento').isDate().withMessage('Fecha de nacimiento inválida').toDate(),
    body('numero_documento').notEmpty().withMessage('El número de documento es requerido').isString().trim().escape(),
    body('email').optional().isEmail().withMessage('Email inválido').normalizeEmail().trim(),
    body('grado_id').optional().isInt({ min: 1 }).withMessage('Grado inválido').toInt(),
    body('seccion_id').optional().isInt({ min: 1 }).withMessage('Sección inválida').toInt(),
];

// ============================================================
// LOGIN
// ============================================================
export const validateLogin = [
    body('username').notEmpty().withMessage('El usuario es requerido').isString().trim().escape(),
    body('password').notEmpty().withMessage('La contraseña es requerida').isString().isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
];

// ============================================================
// REGISTER
// ============================================================
export const validateRegister = [
    body('username').notEmpty().withMessage('El usuario es requerido').isString().isLength({ min: 3 }).withMessage('El usuario debe tener al menos 3 caracteres').trim().escape(),
    body('email').isEmail().withMessage('Email inválido').normalizeEmail().trim(),
    body('password').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres').isString(),
    body('nombres').notEmpty().withMessage('Los nombres son requeridos').isString().trim().escape(),
    body('apellidos').notEmpty().withMessage('Los apellidos son requeridos').isString().trim().escape(),
];

// ============================================================
// ID
// ============================================================
export const validateId = [
    param('id').isInt({ min: 1 }).withMessage('ID inválido').toInt(),
];

// ============================================================
// DOCENTE
// ============================================================
export const validateDocente = [
    body('codigo').optional().isString().trim().escape(),
    body('nombres').notEmpty().withMessage('Los nombres son requeridos').isString().trim().escape(),
    body('apellidos').notEmpty().withMessage('Los apellidos son requeridos').isString().trim().escape(),
    body('numero_documento').notEmpty().withMessage('El número de documento es requerido').isString().trim().escape(),
    body('email').optional().isEmail().withMessage('Email inválido').normalizeEmail().trim(),
];

// ============================================================
// CURSO
// ============================================================
export const validateCurso = [
    body('codigo').optional().isString().trim().escape(),
    body('nombre').notEmpty().withMessage('El nombre es requerido').isString().trim().escape(),
    body('grado_id').optional().isInt({ min: 1 }).withMessage('Grado inválido').toInt(),
    body('docente_id').optional().isInt({ min: 1 }).withMessage('Docente inválido').toInt(),
];

// ============================================================
// EVALUACIÓN
// ============================================================
export const validateEvaluacion = [
    body('codigo').optional().isString().trim().escape(),
    body('nombre').notEmpty().withMessage('El nombre es requerido').isString().trim().escape(),
    body('curso_id').isInt({ min: 1 }).withMessage('Curso inválido').toInt(),
    body('ponderacion').optional().isFloat({ min: 0 }).withMessage('Ponderación inválida').toFloat(),
    body('puntaje_maximo').optional().isFloat({ min: 0 }).withMessage('Puntaje máximo inválido').toFloat(),
];

// ============================================================
// ASISTENCIA
// ============================================================
export const validateAsistencia = [
    body('estudiante_id').isInt({ min: 1 }).withMessage('Estudiante inválido').toInt(),
    body('curso_id').isInt({ min: 1 }).withMessage('Curso inválido').toInt(),
    body('fecha').isDate().withMessage('Fecha inválida').toDate(),
    body('tipo').optional().isIn(['P', 'T', 'FJ', 'FI']).withMessage('Tipo de asistencia inválido'),
];

// ============================================================
// PENSIÓN
// ============================================================
export const validatePension = [
    body('estudiante_id').isInt({ min: 1 }).withMessage('Estudiante inválido').toInt(),
    body('mes').notEmpty().withMessage('El mes es requerido').isDate().withMessage('Fecha de mes inválida').toDate(),
    body('monto').isFloat({ min: 0.01 }).withMessage('El monto debe ser mayor a 0').toFloat(),
    body('fecha_vencimiento').optional().isDate().withMessage('Fecha de vencimiento inválida').toDate(),
];

// ============================================================
// PAGO
// ============================================================
export const validatePago = [
    body('estudiante_id').isInt({ min: 1 }).withMessage('Estudiante inválido').toInt(),
    body('monto').isFloat({ min: 0 }).withMessage('Monto inválido').toFloat(),
    body('fecha_pago').optional().isDate().withMessage('Fecha de pago inválida').toDate(),
    body('medio_pago').optional().isIn(['EFECTIVO', 'TRANSFERENCIA', 'TARJETA', 'OTRO']).withMessage('Medio de pago inválido'),
];

export default {
    validateEstudiante,
    validateLogin,
    validateRegister,
    validateId,
    validateDocente,
    validateCurso,
    validateEvaluacion,
    validateAsistencia,
    validatePension,
    validatePago,
};