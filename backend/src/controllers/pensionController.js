/**
 * ============================================
 * CONTROLADOR: PENSIONES
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import PensionModel from '../models/Pension.js';
import CuotaModel from '../models/Cuota.js';
import { validationResult } from 'express-validator';
import { promisePool } from '../config/database.js';

export const getAll = async (req, res) => {
    try {
        const { estudiante_id, estado, mes_desde, mes_hasta, year } = req.query;

        const pensiones = await PensionModel.findAll({
            estudiante_id,
            estado,
            mes_desde,
            mes_hasta,
            year,
        });

        res.json({
            success: true,
            data: pensiones || [],
            count: (pensiones || []).length,
        });
    } catch (error) {
        console.error('❌ Error en getAll pensiones:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener pensiones',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getById = async (req, res) => {
    try {
        const { id } = req.params;

        const pension = await PensionModel.findById(id);

        if (!pension) {
            return res.status(404).json({
                success: false,
                message: 'Pensión no encontrada',
            });
        }

        res.json({
            success: true,
            data: pension,
        });
    } catch (error) {
        console.error('❌ Error en getById pensión:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener pensión',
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

        const [estudianteRows] = await promisePool.query(
            'SELECT id FROM estudiantes WHERE id = ? AND activo = 1',
            [data.estudiante_id]
        );

        if (estudianteRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Estudiante no encontrado',
            });
        }

        const id = await PensionModel.create(data);
        const pension = await PensionModel.findById(id);

        res.status(201).json({
            success: true,
            data: pension,
            message: 'Pensión creada exitosamente',
        });
    } catch (error) {
        console.error('❌ Error en create pensión:', error);

        if (error.message === 'Estudiante no encontrado') {
            return res.status(404).json({
                success: false,
                message: error.message,
            });
        }

        if (error.message === 'Ya existe una pensión para este estudiante en el mes especificado') {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        res.status(500).json({
            success: false,
            message: 'Error al crear pensión',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const update = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;

        const exists = await PensionModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Pensión no encontrada',
            });
        }

        const updated = await PensionModel.update(id, data);
        if (!updated) {
            return res.status(400).json({
                success: false,
                message: 'No se pudo actualizar la pensión',
            });
        }

        const pension = await PensionModel.findById(id);

        res.json({
            success: true,
            data: pension,
            message: 'Pensión actualizada exitosamente',
        });
    } catch (error) {
        console.error('❌ Error en update pensión:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar pensión',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const deletePension = async (req, res) => {
    try {
        const { id } = req.params;

        const exists = await PensionModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Pensión no encontrada',
            });
        }

        await PensionModel.delete(id);

        res.json({
            success: true,
            message: 'Pensión y sus cuotas eliminadas exitosamente',
        });
    } catch (error) {
        console.error('❌ Error en deletePension:', error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar pensión',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getCuotas = async (req, res) => {
    try {
        const { id } = req.params;

        const pension = await PensionModel.findById(id);
        if (!pension) {
            return res.status(404).json({
                success: false,
                message: 'Pensión no encontrada',
            });
        }

        const cuotas = await CuotaModel.findByPension(id);

        res.json({
            success: true,
            data: cuotas || [],
            count: (cuotas || []).length,
        });
    } catch (error) {
        console.error('❌ Error en getCuotas:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener cuotas de la pensión',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const generarCuotas = async (req, res) => {
    try {
        const { id } = req.params;
        const { numero_cuotas } = req.body;

        const exists = await PensionModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Pensión no encontrada',
            });
        }

        const cuotasGeneradas = await PensionModel.generarCuotas(id, numero_cuotas || 10);

        const cuotas = await CuotaModel.findByPension(id);

        res.json({
            success: true,
            data: cuotas || [],
            message: `Cuotas generadas exitosamente: ${cuotasGeneradas}`,
            count: (cuotas || []).length,
        });
    } catch (error) {
        console.error('❌ Error en generarCuotas:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar cuotas',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getResumen = async (req, res) => {
    try {
        const { year } = req.query;
        const resumen = await PensionModel.getResumen({ year });

        res.json({
            success: true,
            data: resumen || [],
        });
    } catch (error) {
        console.error('❌ Error en getResumen:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener resumen de pensiones',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getEstadisticas = async (req, res) => {
    try {
        const estadisticas = await PensionModel.getEstadisticas();

        res.json({
            success: true,
            data: estadisticas || { total: 0, activas: 0, inactivas: 0, completadas: 0, total_monto: 0, total_pagado: 0, total_pendiente: 0 },
        });
    } catch (error) {
        console.error('❌ Error en getEstadisticas:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estadísticas de pensiones',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export default {
    getAll,
    getById,
    create,
    update,
    deletePension,
    getCuotas,
    generarCuotas,
    getResumen,
    getEstadisticas,
};