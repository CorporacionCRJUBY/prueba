/**
 * ============================================
 * CONTROLADOR: HORARIOS
 * ============================================
 * CRUD de horarios de estudiantes.
 */

import HorarioModel from '../models/Horario.js';

export const getByEstudiante = async (req, res) => {
    try {
        const { estudianteId } = req.params;
        if (isNaN(estudianteId)) {
            return res.status(400).json({ success: false, message: 'ID inválido' });
        }
        const horarios = await HorarioModel.findByEstudianteId(estudianteId);
        res.json({ success: true, data: horarios });
    } catch (error) {
        console.error('❌ getByEstudiante horario error:', error);
        res.status(500).json({ success: false, message: 'Error al obtener horarios' });
    }
};

export const getById = async (req, res) => {
    try {
        const { id } = req.params;
        if (isNaN(id)) {
            return res.status(400).json({ success: false, message: 'ID inválido' });
        }
        const horario = await HorarioModel.findById(id);
        if (!horario) {
            return res.status(404).json({ success: false, message: 'Horario no encontrado' });
        }
        res.json({ success: true, data: horario });
    } catch (error) {
        console.error('❌ getById horario error:', error);
        res.status(500).json({ success: false, message: 'Error al obtener horario' });
    }
};

export const create = async (req, res) => {
    try {
        const { estudianteId } = req.params;
        if (isNaN(estudianteId)) {
            return res.status(400).json({ success: false, message: 'ID inválido' });
        }
        const { curso_id, dia_semana, hora_inicio, hora_fin, aula, docente_nombre, observaciones } = req.body;

        if (!dia_semana || !hora_inicio || !hora_fin) {
            return res.status(400).json({
                success: false,
                message: 'Día de la semana, hora de inicio y hora de fin son obligatorios'
            });
        }

        const id = await HorarioModel.create(estudianteId, {
            curso_id, dia_semana, hora_inicio, hora_fin, aula, docente_nombre, observaciones
        });
        const horario = await HorarioModel.findById(id);
        res.status(201).json({ success: true, data: horario, message: 'Horario creado correctamente' });
    } catch (error) {
        console.error('❌ create horario error:', error);
        res.status(500).json({ success: false, message: 'Error al crear horario' });
    }
};

export const update = async (req, res) => {
    try {
        const { id } = req.params;
        if (isNaN(id)) {
            return res.status(400).json({ success: false, message: 'ID inválido' });
        }
        const updated = await HorarioModel.update(id, req.body);
        if (!updated) {
            return res.status(404).json({ success: false, message: 'Horario no encontrado o sin cambios' });
        }
        const horario = await HorarioModel.findById(id);
        res.json({ success: true, data: horario, message: 'Horario actualizado correctamente' });
    } catch (error) {
        console.error('❌ update horario error:', error);
        res.status(500).json({ success: false, message: 'Error al actualizar horario' });
    }
};

export const deleteHorario = async (req, res) => {
    try {
        const { id } = req.params;
        if (isNaN(id)) {
            return res.status(400).json({ success: false, message: 'ID inválido' });
        }
        const deleted = await HorarioModel.delete(id);
        if (!deleted) {
            return res.status(404).json({ success: false, message: 'Horario no encontrado' });
        }
        res.json({ success: true, message: 'Horario eliminado correctamente' });
    } catch (error) {
        console.error('❌ deleteHorario error:', error);
        res.status(500).json({ success: false, message: 'Error al eliminar horario' });
    }
};
