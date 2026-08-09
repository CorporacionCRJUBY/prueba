/**
 * ============================================
 * CONTROLADOR: EVALUACIONES
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import EvaluacionModel from '../models/Evaluacion.js';
import NotaModel from '../models/Nota.js';
import { validationResult } from 'express-validator';

export const getAll = async (req, res) => {
    try {
        const { curso_id, estado, tipo } = req.query;
        const evaluaciones = await EvaluacionModel.findAll({ curso_id, estado, tipo });

        res.json({
            success: true,
            data: evaluaciones || [],
            count: (evaluaciones || []).length,
        });
    } catch (error) {
        console.error('❌ Get evaluaciones error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener evaluaciones',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const evaluacion = await EvaluacionModel.findById(id);

        if (!evaluacion) {
            return res.status(404).json({
                success: false,
                message: 'Evaluación no encontrada',
            });
        }

        res.json({
            success: true,
            data: evaluacion,
        });
    } catch (error) {
        console.error('❌ Get evaluacion error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener evaluación',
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

        const existing = await EvaluacionModel.findByCodigo(data.codigo);
        if (existing) {
            return res.status(400).json({
                success: false,
                message: 'El código de evaluación ya existe',
            });
        }

        const id = await EvaluacionModel.create(data);
        const evaluacion = await EvaluacionModel.findById(id);

        res.status(201).json({
            success: true,
            data: evaluacion,
            message: 'Evaluación creada exitosamente',
        });
    } catch (error) {
        console.error('❌ Create evaluacion error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al crear evaluación',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const update = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;

        const exists = await EvaluacionModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Evaluación no encontrada',
            });
        }

        const updated = await EvaluacionModel.update(id, data);
        if (!updated) {
            return res.status(400).json({
                success: false,
                message: 'No se pudo actualizar la evaluación',
            });
        }

        const evaluacion = await EvaluacionModel.findById(id);

        res.json({
            success: true,
            data: evaluacion,
            message: 'Evaluación actualizada exitosamente',
        });
    } catch (error) {
        console.error('❌ Update evaluacion error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar evaluación',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const deleteEvaluacion = async (req, res) => {
    try {
        const { id } = req.params;

        const exists = await EvaluacionModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Evaluación no encontrada',
            });
        }

        await EvaluacionModel.delete(id);

        res.json({
            success: true,
            message: 'Evaluación eliminada exitosamente',
        });
    } catch (error) {
        console.error('❌ Delete evaluacion error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar evaluación',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getNotas = async (req, res) => {
    try {
        const { id } = req.params;
        const notas = await EvaluacionModel.getNotas(id);

        res.json({
            success: true,
            data: notas || [],
        });
    } catch (error) {
        console.error('❌ Get notas error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener notas de la evaluación',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const registrarNotas = async (req, res) => {
    try {
        const { id } = req.params;
        const { notas } = req.body;

        const evaluacion = await EvaluacionModel.findById(id);
        if (!evaluacion) {
            return res.status(404).json({
                success: false,
                message: 'Evaluación no encontrada',
            });
        }

        if (!Array.isArray(notas) || notas.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Debe enviar un arreglo "notas" con al menos un registro',
            });
        }

        const puntajeMaximo = Number(evaluacion.puntaje_maximo) || 20;
        const resultados = [];
        const errores = [];

        for (const item of notas) {
            const { estudiante_id, nota, comentario } = item || {};

            if (!estudiante_id) {
                errores.push({ estudiante_id, message: 'estudiante_id es requerido' });
                continue;
            }
            if (nota === undefined || nota === null || nota === '') {
                errores.push({ estudiante_id, message: 'La nota es requerida' });
                continue;
            }
            const notaNum = Number(nota);
            if (Number.isNaN(notaNum) || notaNum < 0 || notaNum > puntajeMaximo) {
                errores.push({
                    estudiante_id,
                    message: `La nota debe ser un número entre 0 y ${puntajeMaximo}`,
                });
                continue;
            }

            try {
                const registrada = await NotaModel.upsert(id, estudiante_id, {
                    nota: notaNum,
                    comentario,
                });
                resultados.push(registrada);
            } catch (err) {
                errores.push({ estudiante_id, message: err.message });
            }
        }

        res.status(errores.length && !resultados.length ? 400 : 200).json({
            success: resultados.length > 0,
            data: resultados,
            errors: errores.length ? errores : undefined,
            message:
                errores.length === 0
                    ? 'Notas registradas exitosamente'
                    : `Se registraron ${resultados.length} de ${notas.length} notas`,
        });
    } catch (error) {
        console.error('❌ Registrar notas error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al registrar notas',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const publicar = async (req, res) => {
    try {
        const { id } = req.params;

        const exists = await EvaluacionModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Evaluación no encontrada',
            });
        }

        await EvaluacionModel.publicar(id);

        res.json({
            success: true,
            message: 'Evaluación publicada exitosamente',
        });
    } catch (error) {
        console.error('❌ Publicar evaluacion error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al publicar evaluación',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export default {
    getAll,
    getById,
    create,
    update,
    deleteEvaluacion,
    getNotas,
    registrarNotas,
    publicar,
};