/**
 * ============================================
 * CONTROLADOR: CURSOS
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import CursoModel from '../models/Curso.js';
import { validationResult } from 'express-validator';

export const getAll = async (req, res) => {
    try {
        const { search, grado_id, docente_id } = req.query;
        const cursos = await CursoModel.findAll({ search, grado_id, docente_id });

        res.json({
            success: true,
            data: cursos || [],
            count: (cursos || []).length,
        });
    } catch (error) {
        console.error('❌ Get cursos error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener cursos',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const curso = await CursoModel.findById(id);

        if (!curso) {
            return res.status(404).json({
                success: false,
                message: 'Curso no encontrado',
            });
        }

        res.json({
            success: true,
            data: curso,
        });
    } catch (error) {
        console.error('❌ Get curso error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener curso',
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

        const existing = await CursoModel.findByCodigo(data.codigo);
        if (existing) {
            return res.status(400).json({
                success: false,
                message: 'El código de curso ya existe',
            });
        }

        const id = await CursoModel.create(data);
        const curso = await CursoModel.findById(id);

        res.status(201).json({
            success: true,
            data: curso,
            message: 'Curso creado exitosamente',
        });
    } catch (error) {
        console.error('❌ Create curso error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al crear curso',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const update = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;

        const exists = await CursoModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Curso no encontrado',
            });
        }

        const updated = await CursoModel.update(id, data);
        if (!updated) {
            return res.status(400).json({
                success: false,
                message: 'No se pudo actualizar el curso',
            });
        }

        const curso = await CursoModel.findById(id);

        res.json({
            success: true,
            data: curso,
            message: 'Curso actualizado exitosamente',
        });
    } catch (error) {
        console.error('❌ Update curso error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar curso',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const deleteCurso = async (req, res) => {
    try {
        const { id } = req.params;

        const exists = await CursoModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Curso no encontrado',
            });
        }

        await CursoModel.delete(id);

        res.json({
            success: true,
            message: 'Curso eliminado exitosamente',
        });
    } catch (error) {
        console.error('❌ Delete curso error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar curso',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getEstudiantes = async (req, res) => {
    try {
        const { id } = req.params;
        const estudiantes = await CursoModel.getEstudiantes(id);

        res.json({
            success: true,
            data: estudiantes || [],
        });
    } catch (error) {
        console.error('❌ Get estudiantes error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estudiantes del curso',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export default {
    getAll,
    getById,
    create,
    update,
    deleteCurso,
    getEstudiantes,
};