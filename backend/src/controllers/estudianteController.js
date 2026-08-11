/**
 * ============================================
 * CONTROLADOR: ESTUDIANTES
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import EstudianteModel from '../models/Estudiante.js';
import NotaModel from '../models/Nota.js';
import AsistenciaModel from '../models/Asistencia.js';
import PagoModel from '../models/Pago.js';
import PensionModel from '../models/Pension.js';
import FichaMedicaModel from '../models/FichaMedica.js';
import HorarioModel from '../models/Horario.js';
import { validationResult } from 'express-validator';
import { guardarFotoBase64 } from '../utils/fotoUpload.js';

export const getAll = async (req, res) => {
    try {
        const { search, grado_id, estado, page = 1, limit = 20 } = req.query;
        const offset = (page - 1) * limit;

        const estudiantes = await EstudianteModel.findAll({
            search,
            grado_id,
            estado,
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        const total = await EstudianteModel.count({ search, grado_id, estado });

        res.json({
            success: true,
            data: estudiantes || [],
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: total || 0,
                pages: Math.ceil((total || 0) / limit)
            }
        });
    } catch (error) {
        console.error('❌ Get estudiantes error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estudiantes',
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
};

export const getById = async (req, res) => {
    try {
        const { id } = req.params;

        if (isNaN(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID inválido'
            });
        }

        const estudiante = await EstudianteModel.findById(id);

        if (!estudiante) {
            return res.status(404).json({
                success: false,
                message: 'Estudiante no encontrado'
            });
        }

        res.json({
            success: true,
            data: estudiante
        });
    } catch (error) {
        console.error('❌ Get estudiante error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estudiante',
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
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
                errors: errors.array()
            });
        }

        const data = req.body;
        data.codigo = await EstudianteModel.getNextCodigo();

        const existingDoc = await EstudianteModel.findByDocumento(data.numero_documento);
        if (existingDoc) {
            return res.status(400).json({
                success: false,
                message: 'El número de documento ya está registrado'
            });
        }

        const id = await EstudianteModel.create(data);
        const estudiante = await EstudianteModel.findById(id);

        res.status(201).json({
            success: true,
            data: estudiante,
            message: 'Estudiante creado exitosamente'
        });
    } catch (error) {
        console.error('❌ Create estudiante error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al crear estudiante',
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
};

export const update = async (req, res) => {
    try {
        const { id } = req.params;
        const data = req.body;

        const exists = await EstudianteModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Estudiante no encontrado'
            });
        }

        const updated = await EstudianteModel.update(id, data);
        if (!updated) {
            return res.status(400).json({
                success: false,
                message: 'No se pudo actualizar el estudiante'
            });
        }

        const estudiante = await EstudianteModel.findById(id);

        res.json({
            success: true,
            data: estudiante,
            message: 'Estudiante actualizado exitosamente'
        });
    } catch (error) {
        console.error('❌ Update estudiante error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar estudiante',
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
};

export const deleteEstudiante = async (req, res) => {
    try {
        const { id } = req.params;

        const exists = await EstudianteModel.findById(id);
        if (!exists) {
            return res.status(404).json({
                success: false,
                message: 'Estudiante no encontrado'
            });
        }

        await EstudianteModel.delete(id);

        res.json({
            success: true,
            message: 'Estudiante eliminado exitosamente'
        });
    } catch (error) {
        console.error('❌ Delete estudiante error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar estudiante',
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
};

export const getStats = async (req, res) => {
    try {
        const stats = await EstudianteModel.getStats();

        res.json({
            success: true,
            data: stats || { total: 0, activos: 0, inactivos: 0, egresados: 0, retirados: 0 }
        });
    } catch (error) {
        console.error('❌ Get stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estadísticas',
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
};

export const getExpediente = async (req, res) => {
    try {
        const { id } = req.params;

        if (isNaN(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID inválido'
            });
        }

        const estudiante = await EstudianteModel.findById(id);
        if (!estudiante) {
            return res.status(404).json({
                success: false,
                message: 'Estudiante no encontrado'
            });
        }

        let notas = [];
        let asistencias = [];
        let pagos = [];
        let pensiones = [];
        let fichaMedica = null;
        let horarios = [];

        try {
            [notas, asistencias, pagos, pensiones, fichaMedica, horarios] = await Promise.all([
                NotaModel.findByEstudianteId(id).catch(() => []),
                AsistenciaModel.findByEstudianteId(id).catch(() => []),
                PagoModel.findByEstudianteId(id).catch(() => []),
                PensionModel.findByEstudianteId(id).catch(() => []),
                FichaMedicaModel.findByEstudianteId(id).catch(() => null),
                HorarioModel.findByEstudianteId(id).catch(() => [])
            ]);
        } catch (dbError) {
            console.error('❌ Error en consultas de base de datos:', dbError);
            notas = [];
            asistencias = [];
            pagos = [];
            pensiones = [];
            fichaMedica = null;
            horarios = [];
        }

        notas = notas || [];
        asistencias = asistencias || [];
        pagos = pagos || [];
        pensiones = pensiones || [];
        horarios = horarios || [];

        const totalAsistencias = asistencias.length;
        const presentes = asistencias.filter(a => a.tipo === 'P' || a.tipo === 'PRESENTE').length;
        const porcentajeAsistencia = totalAsistencias > 0
            ? Number(((presentes / totalAsistencias) * 100).toFixed(1))
            : null;

        const notasConValor = notas.filter(n => n.nota !== null && n.nota !== undefined);
        const promedioNotas = notasConValor.length > 0
            ? Number((notasConValor.reduce((sum, n) => sum + Number(n.nota), 0) / notasConValor.length).toFixed(2))
            : null;

        const totalPagado = pagos
            .filter(p => p.estado === 'COMPLETADO' || p.estado === 'COMPLETED')
            .reduce((sum, p) => sum + Number(p.monto || 0), 0);

        const responseData = {
            estudiante,
            academico: {
                notas: notas,
                promedio: promedioNotas
            },
            asistencia: {
                registros: asistencias,
                porcentaje: porcentajeAsistencia,
                total_registros: totalAsistencias,
                presentes
            },
            financiero: {
                pensiones: pensiones,
                pagos: pagos,
                total_pagado: Number(totalPagado.toFixed(2))
            },
            ficha_medica: fichaMedica,
            horarios: horarios
        };

        res.json({
            success: true,
            data: responseData
        });
    } catch (error) {
        console.error('❌ Get expediente error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener el expediente del estudiante',
            ...(process.env.NODE_ENV === 'development' && {
                error: error.message,
                stack: error.stack
            })
        });
    }
};

export const getSiguienteCodigo = async (req, res) => {
    try {
        const codigo = await EstudianteModel.getNextCodigo();
        res.json({
            success: true,
            data: { codigo }
        });
    } catch (error) {
        console.error('❌ Error en getSiguienteCodigo estudiante:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar el siguiente código',
            ...(process.env.NODE_ENV === 'development' && { error: error.message })
        });
    }
};

export const uploadFoto = async (req, res) => {
    try {
        const { id } = req.params;
        const { foto } = req.body;

        const estudiante = await EstudianteModel.findById(id);
        if (!estudiante) {
            return res.status(404).json({
                success: false,
                message: 'Estudiante no encontrado'
            });
        }

        if (!foto) {
            return res.status(400).json({
                success: false,
                message: 'No se envió ninguna imagen'
            });
        }

        const fotoUrl = guardarFotoBase64({
            base64Data: foto,
            entidad: 'estudiantes',
            id: id,
            req
        });

        await EstudianteModel.updateFoto(id, fotoUrl);

        res.json({
            success: true,
            data: { foto_url: fotoUrl },
            message: 'Foto de perfil actualizada exitosamente'
        });
    } catch (error) {
        console.error('❌ Error en uploadFoto estudiante:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Error al subir la foto'
        });
    }
};

/**
 * Subir foto de cédula/ID del encargado (frontal o posterior).
 * PUT /api/estudiantes/:id/encargado-foto
 * Body: { lado: 'frontal' | 'posterior', foto: 'base64...' }
 */
export const uploadEncargadoFoto = async (req, res) => {
    try {
        const { id } = req.params;
        const { lado, foto } = req.body;

        const estudiante = await EstudianteModel.findById(id);
        if (!estudiante) {
            return res.status(404).json({
                success: false,
                message: 'Estudiante no encontrado'
            });
        }

        if (!foto) {
            return res.status(400).json({
                success: false,
                message: 'No se envió ninguna imagen'
            });
        }

        if (!lado || !['frontal', 'posterior'].includes(lado)) {
            return res.status(400).json({
                success: false,
                message: 'Debe especificar el lado de la cédula: frontal o posterior'
            });
        }

        const fieldName = `encargado_foto_${lado}`;
        const fotoUrl = guardarFotoBase64({
            base64Data: foto,
            entidad: 'estudiantes',
            id: `${id}_cedula_${lado}`,
            req
        });

        await EstudianteModel.update(id, { [fieldName]: fotoUrl });

        res.json({
            success: true,
            data: { [fieldName]: fotoUrl },
            message: `Foto ${lado} de la cédula del encargado actualizada exitosamente`
        });
    } catch (error) {
        console.error('❌ Error en uploadEncargadoFoto:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Error al subir la foto de la cédula'
        });
    }
};

export default {
    getAll,
    getById,
    create,
    update,
    deleteEstudiante,
    getStats,
    getExpediente,
    getSiguienteCodigo,
    uploadFoto,
    uploadEncargadoFoto,
};