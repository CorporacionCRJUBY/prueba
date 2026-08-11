/**
 * Sucursal Controller — CRUD operations for campuses
 */
import Sucursal from '../models/Sucursal.js';

export const getAll = async (req, res) => {
  try {
    const sucursales = await Sucursal.findAll();
    res.json(sucursales);
  } catch (error) {
    console.error('Error al obtener sucursales:', error);
    res.status(500).json({ message: 'Error al obtener sucursales' });
  }
};

export const getById = async (req, res) => {
  try {
    const sucursal = await Sucursal.findById(req.params.id);
    if (!sucursal) return res.status(404).json({ message: 'Sucursal no encontrada' });
    res.json(sucursal);
  } catch (error) {
    console.error('Error al obtener sucursal:', error);
    res.status(500).json({ message: 'Error al obtener sucursal' });
  }
};

export const create = async (req, res) => {
  try {
    const sucursal = await Sucursal.create(req.body);
    res.status(201).json(sucursal);
  } catch (error) {
    console.error('Error al crear sucursal:', error);
    res.status(500).json({ message: 'Error al crear sucursal' });
  }
};

export const update = async (req, res) => {
  try {
    const sucursal = await Sucursal.update(req.params.id, req.body);
    if (!sucursal) return res.status(404).json({ message: 'Sucursal no encontrada' });
    res.json(sucursal);
  } catch (error) {
    console.error('Error al actualizar sucursal:', error);
    res.status(500).json({ message: 'Error al actualizar sucursal' });
  }
};

export const remove = async (req, res) => {
  try {
    await Sucursal.delete(req.params.id);
    res.json({ message: 'Sucursal eliminada correctamente' });
  } catch (error) {
    console.error('Error al eliminar sucursal:', error);
    res.status(500).json({ message: 'Error al eliminar sucursal' });
  }
};

export const getStats = async (req, res) => {
  try {
    const stats = await Sucursal.getStats();
    res.json(stats);
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ message: 'Error al obtener estadísticas' });
  }
};
