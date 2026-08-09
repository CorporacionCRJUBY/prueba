/**
 * ============================================
 * CONTROLADOR: FICHA MÉDICA
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import FichaMedicaModel from '../models/FichaMedica.js';
import EstudianteModel from '../models/Estudiante.js';

export const getByEstudiante = async (req, res) => {
    try {
        const { estudianteId } = req.params;

        const estudiante = await EstudianteModel.findById(estudianteId);
        if (!estudiante) {
            return res.status(404).json({
                success: false,
                message: 'Estudiante no encontrado',
            });
        }

        const ficha = await FichaMedicaModel.findByEstudianteId(estudianteId);

        res.json({
            success: true,
            data: ficha || null,
        });
    } catch (error) {
        console.error('❌ Get ficha médica error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener la ficha médica',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const upsert = async (req, res) => {
    try {
        const { estudianteId } = req.params;

        const estudiante = await EstudianteModel.findById(estudianteId);
        if (!estudiante) {
            return res.status(404).json({
                success: false,
                message: 'Estudiante no encontrado',
            });
        }

        const ficha = await FichaMedicaModel.upsert(estudianteId, req.body);

        res.json({
            success: true,
            data: ficha,
            message: 'Ficha médica guardada exitosamente',
        });
    } catch (error) {
        console.error('❌ Save ficha médica error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al guardar la ficha médica',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const deleteFichaMedica = async (req, res) => {
    try {
        const { estudianteId } = req.params;
        await FichaMedicaModel.delete(estudianteId);

        res.json({
            success: true,
            message: 'Ficha médica eliminada exitosamente',
        });
    } catch (error) {
        console.error('❌ Delete ficha médica error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al eliminar la ficha médica',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export default {
    getByEstudiante,
    upsert,
    deleteFichaMedica,
};