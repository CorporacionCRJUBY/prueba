/**
 * ============================================
 * CONTROLADOR: ASISTENCIA
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 *
 * Niveles de acceso:
 *  - DOCENTE:    acceso temporal — solo puede registrar/modificar
 *                asistencias dentro de las 24 horas posteriores a la
 *                fecha_hora del registro o de la fecha de la clase.
 *  - ADMIN:      acceso privilegiado — puede registrar/modificar más
 *                allá de 24 h (hasta 30 días) pero no registros bloqueados.
 *  - SUPER_ADMIN: acceso completo — puede hacer cualquier cosa, en
 *                cualquier momento, incluso desbloquear/forzar.
 * ============================================
 */

import AsistenciaModel from '../models/Asistencia.js';
import { validationResult } from 'express-validator';

/**
 * Verifica si el usuario puede realizar la acción sobre una asistencia
 * según su rol y la ventana de tiempo.
 * @param {object} asistencia - registro de asistencia (debe tener fecha_hora o fecha)
 * @param {string} rol - rol del usuario
 * @returns {{ allowed: boolean, message?: string }}
 */
function checkTimeWindow(asistencia, rol) {
    // SUPER_ADMIN: acceso completo
    if (rol === 'SUPER_ADMIN') {
        return { allowed: true };
    }

    // Si el registro está bloqueado, solo SUPER_ADMIN puede modificarlo
    if (asistencia && asistencia.bloqueado) {
        return { allowed: false, message: 'Este registro de asistencia está bloqueado. Solo un Super Administrador puede modificarlo.' };
    }

    // Determinar la fecha de referencia del registro
    let referenceDate;
    if (asistencia && asistencia.fecha_hora) {
        referenceDate = new Date(asistencia.fecha_hora);
    } else if (asistencia && asistencia.fecha) {
        // fecha viene como string YYYY-MM-DD; asumir fin del día
        referenceDate = new Date(asistencia.fecha + 'T23:59:59');
    } else {
        // Sin referencia, permitir (registro nuevo sin fecha previa)
        return { allowed: true };
    }

    const now = new Date();
    const diffHours = (now - referenceDate) / (1000 * 60 * 60);

    // ADMIN: acceso privilegiado — hasta 30 días
    if (rol === 'ADMIN') {
        if (diffHours > 30 * 24) {
            return { allowed: false, message: 'No puede modificar asistencias con más de 30 días de antigüedad. Contacte al Super Administrador.' };
        }
        return { allowed: true };
    }

    // DIRECTOR / COORDINADOR: acceso privilegiado extendido — hasta 7 días
    if (rol === 'DIRECTOR' || rol === 'COORDINADOR') {
        if (diffHours > 7 * 24) {
            return { allowed: false, message: 'No puede modificar asistencias con más de 7 días de antigüedad.' };
        }
        return { allowed: true };
    }

    // DOCENTE: acceso temporal — solo dentro de 24 horas
    if (rol === 'DOCENTE') {
        if (diffHours > 24) {
            return { allowed: false, message: 'El plazo de 24 horas para registrar o modificar esta asistencia ha expirado. Contacte a su coordinador o administrador.' };
        }
        // También verificar que no sea una fecha futura lejana (más de 1 hora en el futuro)
        if (diffHours < -1) {
            return { allowed: false, message: 'No puede registrar asistencias con fechas futuras.' };
        }
        return { allowed: true };
    }

    // Cualquier otro rol: sin acceso
    return { allowed: false, message: 'No tiene permisos para modificar asistencias.' };
}

/**
 * Verifica la ventana de tiempo para un registro NUEVO (create)
 * usando la fecha del body.
 */
function checkTimeWindowForCreate(data, rol) {
    if (rol === 'SUPER_ADMIN' || rol === 'ADMIN') {
        return { allowed: true };
    }

    const fechaStr = data.fecha_hora || data.fecha;
    if (!fechaStr) {
        return { allowed: true };
    }

    const referenceDate = new Date(fechaStr);
    const now = new Date();
    const diffHours = (now - referenceDate) / (1000 * 60 * 60);

    if (rol === 'DIRECTOR' || rol === 'COORDINADOR') {
        if (diffHours > 7 * 24) {
            return { allowed: false, message: 'No puede registrar asistencias con más de 7 días de antigüedad.' };
        }
        return { allowed: true };
    }

    if (rol === 'DOCENTE') {
        if (diffHours > 24) {
            return { allowed: false, message: 'El plazo de 24 horas para registrar esta asistencia ha expirado.' };
        }
        if (diffHours < -1) {
            return { allowed: false, message: 'No puede registrar asistencias con fechas futuras.' };
        }
        return { allowed: true };
    }

    return { allowed: false, message: 'No tiene permisos para registrar asistencias.' };
}

export const getAll = async (req, res) => {
    try {
        const { estudiante_id, curso_id, fecha_inicio, fecha_fin, fecha } = req.query;
        const asistencias = await AsistenciaModel.findAll({
            estudiante_id,
            curso_id,
            fecha_desde: fecha || fecha_inicio,
            fecha_hasta: fecha || fecha_fin,
        });

        res.json({
            success: true,
            data: asistencias || [],
            count: (asistencias || []).length,
        });
    } catch (error) {
        console.error('❌ Get asistencias error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener asistencias',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const asistencia = await AsistenciaModel.findById(id);

        if (!asistencia) {
            return res.status(404).json({
                success: false,
                message: 'Asistencia no encontrada',
            });
        }

        res.json({
            success: true,
            data: asistencia,
        });
    } catch (error) {
        console.error('❌ Get asistencia error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener asistencia',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const create = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Error de validación',
                errors: errors.array(),
            });
        }

        const data = req.body;
        const rol = req.user?.rol || 'DOCENTE';

        // Verificar ventana de tiempo según rol
        const windowCheck = checkTimeWindowForCreate(data, rol);
        if (!windowCheck.allowed) {
            return res.status(403).json({
                success: false,
                message: windowCheck.message,
            });
        }

        const existing = await AsistenciaModel.findByEstudianteCursoFecha(
            data.estudiante_id,
            data.curso_id,
            data.fecha
        );

        if (existing) {
            return res.status(400).json({
                success: false,
                message: 'Ya existe un registro de asistencia para este estudiante en esta fecha',
            });
        }

        // Añadir metadatos de auditoría
        const enrichedData = {
            ...data,
            registrado_por: req.user?.id || null,
            fecha_hora: data.fecha_hora || new Date().toISOString(),
        };

        const id = await AsistenciaModel.create(enrichedData);
        const asistencia = await AsistenciaModel.findById(id);

        res.status(201).json({
            success: true,
            data: asistencia,
            message: 'Asistencia registrada exitosamente',
        });
    } catch (error) {
        console.error('❌ Create asistencia error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al registrar asistencia',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const update = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;
        const rol = req.user?.rol || 'DOCENTE';

        const exists = await AsistenciaModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Asistencia no encontrada',
            });
        }

        // Verificar ventana de tiempo según rol
        const windowCheck = checkTimeWindow(exists, rol);
        if (!windowCheck.allowed) {
            return res.status(403).json({
                success: false,
                message: windowCheck.message,
            });
        }

        const updated = await AsistenciaModel.update(id, data);
        if (!updated) {
            return res.status(400).json({
                success: false,
                message: 'No se pudo actualizar la asistencia',
            });
        }

        const asistencia = await AsistenciaModel.findById(id);

        res.json({
            success: true,
            data: asistencia,
            message: 'Asistencia actualizada exitosamente',
        });
    } catch (error) {
        console.error('❌ Update asistencia error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar asistencia',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const deleteAsistencia = async (req, res) => {
    try {
        const { id } = req.params;
        const rol = req.user?.rol || 'DOCENTE';

        const exists = await AsistenciaModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Asistencia no encontrada',
            });
        }

        // Verificar ventana de tiempo según rol
        const windowCheck = checkTimeWindow(exists, rol);
        if (!windowCheck.allowed) {
            return res.status(403).json({
                success: false,
                message: windowCheck.message,
            });
        }

        await AsistenciaModel.delete(id);

        res.json({
            success: true,
            message: 'Asistencia eliminada exitosamente',
        });
    } catch (error) {
        console.error('❌ Delete asistencia error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar asistencia',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getStats = async (req, res) => {
    try {
        const { estudiante_id, curso_id } = req.query;
        const stats = await AsistenciaModel.getStats({ estudiante_id, curso_id });

        res.json({
            success: true,
            data: stats || { total: 0, presentes: 0, ausentes: 0, tardanzas: 0 },
        });
    } catch (error) {
        console.error('❌ Get stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estadísticas de asistencia',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const registerMassive = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Error de validación',
                errors: errors.array(),
            });
        }

        const { asistencias } = req.body;
        const rol = req.user?.rol || 'DOCENTE';

        if (!Array.isArray(asistencias) || asistencias.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Debe proporcionar un array de asistencias',
            });
        }

        const results = [];
        for (const asistencia of asistencias) {
            try {
                // Verificar ventana de tiempo para cada registro
                const windowCheck = checkTimeWindowForCreate(asistencia, rol);
                if (!windowCheck.allowed) {
                    results.push({
                        estudiante_id: asistencia.estudiante_id,
                        status: 'denied',
                        message: windowCheck.message,
                    });
                    continue;
                }

                const existing = await AsistenciaModel.findByEstudianteCursoFecha(
                    asistencia.estudiante_id,
                    asistencia.curso_id,
                    asistencia.fecha
                );

                if (existing) {
                    results.push({
                        estudiante_id: asistencia.estudiante_id,
                        status: 'skipped',
                        message: 'Ya existe registro para esta fecha',
                    });
                    continue;
                }

                const enrichedData = {
                    ...asistencia,
                    registrado_por: req.user?.id || null,
                    fecha_hora: asistencia.fecha_hora || new Date().toISOString(),
                };

                await AsistenciaModel.create(enrichedData);
                results.push({
                    estudiante_id: asistencia.estudiante_id,
                    status: 'created',
                    message: 'Asistencia registrada',
                });
            } catch (error) {
                results.push({
                    estudiante_id: asistencia.estudiante_id,
                    status: 'error',
                    message: error.message,
                });
            }
        }

        res.json({
            success: true,
            data: results,
            message: 'Registro masivo completado',
        });
    } catch (error) {
        console.error('❌ Register massive error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al registrar asistencias masivas',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

/**
 * Bloquear/desbloquear un registro de asistencia (solo SUPER_ADMIN)
 */
export const toggleBloqueo = async (req, res) => {
    try {
        const { id } = req.params;
        const { bloqueado } = req.body;

        const exists = await AsistenciaModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Asistencia no encontrada',
            });
        }

        const updated = await AsistenciaModel.update(id, { bloqueado: !!bloqueado });
        const asistencia = await AsistenciaModel.findById(id);

        res.json({
            success: true,
            data: asistencia,
            message: bloqueado ? 'Asistencia bloqueada' : 'Asistencia desbloqueada',
        });
    } catch (error) {
        console.error('❌ Toggle bloqueo error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al cambiar estado de bloqueo',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export default {
    getAll,
    getById,
    create,
    update,
    deleteAsistencia,
    getStats,
    registerMassive,
    toggleBloqueo,
};
