/**
 * ============================================
 * JWT UTILS
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'erp-colegio-demo-secret-key-2024';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';

/**
 * Genera un token JWT
 * @param {Object} payload - Datos a incluir en el token
 * @returns {string} Token JWT
 */
export const generateToken = (payload) => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRE });
};

/**
 * Genera un refresh token JWT
 * @param {Object} payload - Datos a incluir en el token
 * @returns {string} Refresh token JWT
 */
export const generateRefreshToken = (payload) => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' });
};

/**
 * Verifica un token JWT
 * @param {string} token - Token a verificar
 * @returns {Object|null} Payload del token o null si es inválido
 */
export const verifyToken = (token) => {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (error) {
        return null;
    }
};

export default { generateToken, generateRefreshToken, verifyToken };