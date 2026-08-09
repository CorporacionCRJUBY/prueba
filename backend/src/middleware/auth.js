/**
 * ============================================
 * MIDDLEWARE: AUTENTICACIÓN
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { verifyToken } from '../utils/jwt.js';

/**
 * Middleware de autenticación - Verifica que el usuario tenga un token válido
 */
export const auth = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Token no proporcionado',
            });
        }

        const decoded = verifyToken(token);
        if (!decoded) {
            return res.status(401).json({
                success: false,
                message: 'Token inválido o expirado',
            });
        }

        req.user = decoded;
        next();
    } catch (error) {
        console.error('❌ Auth middleware error:', error);
        res.status(401).json({
            success: false,
            message: 'Error de autenticación',
        });
    }
};

/**
 * Middleware de autorización - Verifica que el usuario tenga uno de los roles permitidos
 */
export const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Usuario no autenticado',
            });
        }

        if (!roles.includes(req.user.rol)) {
            return res.status(403).json({
                success: false,
                message: 'No tienes permisos para realizar esta acción',
                required_roles: roles,
                user_role: req.user.rol,
            });
        }

        next();
    };
};

export default { auth, authorize };