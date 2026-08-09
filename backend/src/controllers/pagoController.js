/**
 * ============================================
 * CONTROLADOR: PAGOS
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import PagoModel from '../models/Pago.js';
import { validationResult } from 'express-validator';

export const getAll = async (req, res) => {
    try {
        const { estudiante_id, pension_id, estado, fecha_desde, fecha_hasta, limit, sortBy, sortOrder } = req.query;

        const filters = {};
        if (estudiante_id) filters.estudiante_id = estudiante_id;
        if (pension_id) filters.pension_id = pension_id;
        if (estado) filters.estado = estado;
        if (fecha_desde) filters.fecha_desde = fecha_desde;
        if (fecha_hasta) filters.fecha_hasta = fecha_hasta;
        if (limit) filters.limit = limit;
        if (sortBy) filters.sortBy = sortBy;
        if (sortOrder) filters.sortOrder = sortOrder;

        const pagos = await PagoModel.findAll(filters);

        res.json({
            success: true,
            data: pagos || [],
            count: (pagos || []).length,
        });
    } catch (error) {
        console.error('❌ Get pagos error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener pagos',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const pago = await PagoModel.findById(id);

        if (!pago) {
            return res.status(404).json({
                success: false,
                message: 'Pago no encontrado',
            });
        }

        res.json({
            success: true,
            data: pago,
        });
    } catch (error) {
        console.error('❌ Get pago error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener pago',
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
        const id = await PagoModel.create(data);
        const pago = await PagoModel.findById(id);

        res.status(201).json({
            success: true,
            data: pago,
            message: 'Pago registrado exitosamente',
        });
    } catch (error) {
        console.error('❌ Create pago error:', error);

        const knownErrors = [
            'El estudiante es requerido',
            'El monto debe ser mayor a 0',
            'La cuota indicada no existe',
            'Esta cuota ya se encuentra pagada en su totalidad',
        ];

        if (knownErrors.includes(error.message)) {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        res.status(500).json({
            success: false,
            message: 'Error al registrar pago',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const update = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;

        const exists = await PagoModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Pago no encontrado',
            });
        }

        const updated = await PagoModel.update(id, data);
        if (!updated) {
            return res.status(400).json({
                success: false,
                message: 'No se pudo actualizar el pago',
            });
        }

        const pago = await PagoModel.findById(id);

        res.json({
            success: true,
            data: pago,
            message: 'Pago actualizado exitosamente',
        });
    } catch (error) {
        console.error('❌ Update pago error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar pago',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const deletePago = async (req, res) => {
    try {
        const { id } = req.params;

        const exists = await PagoModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Pago no encontrado',
            });
        }

        await PagoModel.delete(id);

        res.json({
            success: true,
            message: 'Pago eliminado exitosamente',
        });
    } catch (error) {
        console.error('❌ Delete pago error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar pago',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getStats = async (req, res) => {
    try {
        const { fecha_inicio, fecha_fin } = req.query;

        const filters = {};
        if (fecha_inicio) filters.fecha_inicio = fecha_inicio;
        if (fecha_fin) filters.fecha_fin = fecha_fin;

        const stats = await PagoModel.getStats(filters);

        res.json({
            success: true,
            data: stats || { total: 0, completados: 0, pendientes: 0, cancelados: 0, total_monto: 0, total_pagado: 0, total_pendiente: 0 },
        });
    } catch (error) {
        console.error('❌ Get stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estadísticas de pagos',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export default {
    getAll,
    getById,
    create,
    update,
    deletePago,
    getStats,
};