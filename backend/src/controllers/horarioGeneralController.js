/**
 * HorarioGeneral Controller — General schedule (Mon-Fri) operations
 */
import HorarioGeneral from '../models/HorarioGeneral.js';

export const getAll = async (req, res) => {
  try {
    const horarios = await HorarioGeneral.findAll(req.query);
    res.json(horarios);
  } catch (error) {
    console.error('Error al obtener horarios generales:', error);
    res.status(500).json({ message: 'Error al obtener horarios' });
  }
};

export const getById = async (req, res) => {
  try {
    const horario = await HorarioGeneral.findById(req.params.id);
    if (!horario) return res.status(404).json({ message: 'Horario no encontrado' });
    res.json(horario);
  } catch (error) {
    console.error('Error al obtener horario:', error);
    res.status(500).json({ message: 'Error al obtener horario' });
  }
};

export const create = async (req, res) => {
  try {
    const horario = await HorarioGeneral.create(req.body);
    res.status(201).json(horario);
  } catch (error) {
    console.error('Error al crear horario:', error);
    res.status(500).json({ message: 'Error al crear horario' });
  }
};

export const update = async (req, res) => {
  try {
    const horario = await HorarioGeneral.update(req.params.id, req.body);
    if (!horario) return res.status(404).json({ message: 'Horario no encontrado' });
    res.json(horario);
  } catch (error) {
    console.error('Error al actualizar horario:', error);
    res.status(500).json({ message: 'Error al actualizar horario' });
  }
};

export const remove = async (req, res) => {
  try {
    await HorarioGeneral.delete(req.params.id);
    res.json({ message: 'Horario eliminado correctamente' });
  } catch (error) {
    console.error('Error al eliminar horario:', error);
    res.status(500).json({ message: 'Error al eliminar horario' });
  }
};

export const getByDocente = async (req, res) => {
  try {
    const horarios = await HorarioGeneral.getByDocente(req.params.docenteId);
    res.json(horarios);
  } catch (error) {
    console.error('Error al obtener horarios del docente:', error);
    res.status(500).json({ message: 'Error al obtener horarios del docente' });
  }
};
