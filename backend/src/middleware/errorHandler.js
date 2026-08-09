/**
 * ============================================
 * MIDDLEWARE: MANEJO DE ERRORES
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

/**
 * Middleware global de manejo de errores
 */
export const errorHandler = (err, req, res, next) => {
    console.error('❌ Error:', err.stack || err.message);

    const status = err.status || 500;
    const message = err.message || 'Error interno del servidor';

    res.status(status).json({
        success: false,
        message,
        ...(process.env.NODE_ENV === 'development' && {
            stack: err.stack,
            error: err.message,
        }),
    });
};

/**
 * Middleware para manejar rutas no encontradas (404)
 */
export const notFoundHandler = (req, res) => {
    res.status(404).json({
        success: false,
        message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    });
};

export default { errorHandler, notFoundHandler };