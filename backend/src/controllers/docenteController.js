/**
 * ============================================
 * CONTROLADOR: DOCENTES
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import DocenteModel from '../models/Docente.js';
import { validationResult } from 'express-validator';
import { guardarFotoBase64 } from '../utils/fotoUpload.js';

export const getAll = async (req, res) => {
    try {
        const { search, especialidad, estado } = req.query;
        const docentes = await DocenteModel.findAll({ search, especialidad, estado });

        res.json({
            success: true,
            data: docentes || [],
            count: (docentes || []).length,
        });
    } catch (error) {
        console.error('❌ Get docentes error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener docentes',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getById = async (req, res) => {
    try {
        const { id } = req.params;
        const docente = await DocenteModel.findById(id);

        if (!docente) {
            return res.status(404).json({
                success: false,
                message: 'Docente no encontrado',
            });
        }

        res.json({
            success: true,
            data: docente,
        });
    } catch (error) {
        console.error('❌ Get docente error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener docente',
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
        data.codigo = await DocenteModel.getNextCodigo();

        const id = await DocenteModel.create(data);
        const docente = await DocenteModel.findById(id);

        res.status(201).json({
            success: true,
            data: docente,
            message: 'Docente creado exitosamente',
        });
    } catch (error) {
        console.error('❌ Create docente error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al crear docente',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const update = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;

        const exists = await DocenteModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Docente no encontrado',
            });
        }

        const updated = await DocenteModel.update(id, data);
        if (!updated) {
            return res.status(400).json({
                success: false,
                message: 'No se pudo actualizar el docente',
            });
        }

        const docente = await DocenteModel.findById(id);

        res.json({
            success: true,
            data: docente,
            message: 'Docente actualizado exitosamente',
        });
    } catch (error) {
        console.error('❌ Update docente error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar docente',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const deleteDocente = async (req, res) => {
    try {
        const { id } = req.params;

        const exists = await DocenteModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Docente no encontrado',
            });
        }

        await DocenteModel.delete(id);

        res.json({
            success: true,
            message: 'Docente eliminado exitosamente',
        });
    } catch (error) {
        console.error('❌ Delete docente error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar docente',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getStats = async (req, res) => {
    try {
        const stats = await DocenteModel.getStats();

        res.json({
            success: true,
            data: stats || { total: 0, activos: 0, inactivos: 0 },
        });
    } catch (error) {
        console.error('❌ Get stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estadísticas',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getCursos = async (req, res) => {
    try {
        const { id } = req.params;
        const cursos = await DocenteModel.getCursos(id);

        res.json({
            success: true,
            data: cursos || [],
        });
    } catch (error) {
        console.error('❌ Get cursos error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener cursos del docente',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

/**
 * Obtiene el perfil completo del docente, incluyendo:
 * - Datos del docente
 * - Usuario vinculado (cuenta)
 * - Cursos asignados
 * - Asistencias registradas
 */
export const getProfile = async (req, res) => {
    try {
        const { id } = req.params;

        const docente = await DocenteModel.findById(id);
        if (!docente) {
            return res.status(404).json({
                success: false,
                message: 'Docente no encontrado',
            });
        }

        const [linkedUser, cursos, asistencias] = await Promise.all([
            DocenteModel.getLinkedUser(id).catch(() => null),
            DocenteModel.getCursos(id).catch(() => []),
            DocenteModel.getAsistenciasRegistradas(id, 50).catch(() => []),
        ]);

        res.json({
            success: true,
            data: {
                ...docente,
                usuario_vinculado: linkedUser,
                cursos: cursos || [],
                asistencias_registradas: asistencias || [],
            },
        });
    } catch (error) {
        console.error('❌ Get docente profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener el perfil del docente',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

/**
 * Obtiene las asistencias registradas por un docente.
 */
export const getAsistencias = async (req, res) => {
    try {
        const { id } = req.params;
        const { limit = 100 } = req.query;

        const docente = await DocenteModel.findById(id);
        if (!docente) {
            return res.status(404).json({
                success: false,
                message: 'Docente no encontrado',
            });
        }

        const asistencias = await DocenteModel.getAsistenciasRegistradas(id, parseInt(limit));

        res.json({
            success: true,
            data: asistencias || [],
            count: (asistencias || []).length,
        });
    } catch (error) {
        console.error('❌ Get asistencias docente error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener asistencias del docente',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getSiguienteCodigo = async (req, res) => {
    try {
        const codigo = await DocenteModel.getNextCodigo();
        res.json({
            success: true,
            data: { codigo },
        });
    } catch (error) {
        console.error('❌ Get siguiente codigo docente error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar el siguiente código',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const uploadFoto = async (req, res) => {
    try {
        const { id } = req.params;
        const { foto } = req.body;

        const docente = await DocenteModel.findById(id);
        if (!docente) {
            return res.status(404).json({
                success: false,
                message: 'Docente no encontrado',
            });
        }

        if (!foto) {
            return res.status(400).json({
                success: false,
                message: 'No se envió ninguna imagen',
            });
        }

        const fotoUrl = guardarFotoBase64({
            base64Data: foto,
            entidad: 'docentes',
            id: id,
            req,
        });

        await DocenteModel.updateFoto(id, fotoUrl);

        res.json({
            success: true,
            data: { foto_url: fotoUrl },
            message: 'Foto de perfil actualizada exitosamente',
        });
    } catch (error) {
        console.error('❌ Error en uploadFoto docente:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Error al subir la foto',
        });
    }
};

export default {
    getAll,
    getById,
    create,
    update,
    deleteDocente,
    getStats,
    getCursos,
    getProfile,
    getAsistencias,
    getSiguienteCodigo,
    uploadFoto,
};