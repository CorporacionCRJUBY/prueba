/**
 * ============================================
 * CONTROLADOR: ASISTENCIA
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import AsistenciaModel from '../models/Asistencia.js';
import { validationResult } from 'express-validator';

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

        const id = await AsistenciaModel.create(data);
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

        const exists = await AsistenciaModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Asistencia no encontrada',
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

        const exists = await AsistenciaModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Asistencia no encontrada',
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

        if (!Array.isArray(asistencias) || asistencias.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Debe proporcionar un array de asistencias',
            });
        }

        const results = [];
        for (const asistencia of asistencias) {
            try {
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

                await AsistenciaModel.create(asistencia);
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

export default {
    getAll,
    getById,
    create,
    update,
    deleteAsistencia,
    getStats,
    registerMassive,
};