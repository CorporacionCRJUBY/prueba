/**
 * ============================================
 * CONTROLADOR: USUARIOS
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import UsuarioModel from '../models/Usuario.js';
import { validationResult } from 'express-validator';

const ROLES_VALIDOS = ['SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE', 'SECRETARIA', 'ESTUDIANTE', 'PADRE'];

export const getAll = async (req, res) => {
    try {
        const { search, rol, page = 1, limit = 20 } = req.query;
        const result = await UsuarioModel.findAll({ search, rol, page, limit });

        res.json({
            success: true,
            data: result.data || [],
            pagination: result.pagination || { page: 1, limit: 20, total: 0, pages: 0 },
        });
    } catch (error) {
        console.error('❌ Get usuarios error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener usuarios',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getById = async (req, res) => {
    try {
        const usuario = await UsuarioModel.findByIdAny(req.params.id);
        if (!usuario) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado',
            });
        }
        res.json({ success: true, data: usuario });
    } catch (error) {
        console.error('❌ Get usuario error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener el usuario',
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

        const { username, email, password, nombres, apellidos, rol } = req.body;

        if (rol && !ROLES_VALIDOS.includes(rol)) {
            return res.status(400).json({
                success: false,
                message: 'Rol inválido',
            });
        }

        const existingUser = await UsuarioModel.findByUsername(username);
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'El nombre de usuario ya está en uso',
            });
        }

        const existingEmail = await UsuarioModel.findByEmail(email);
        if (existingEmail) {
            return res.status(400).json({
                success: false,
                message: 'El email ya está registrado',
            });
        }

        const id = await UsuarioModel.create({ username, email, password, nombres, apellidos, rol });
        const usuario = await UsuarioModel.findByIdAny(id);

        res.status(201).json({
            success: true,
            data: usuario,
            message: 'Usuario creado exitosamente',
        });
    } catch (error) {
        console.error('❌ Create usuario error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al crear el usuario',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const update = async (req, res) => {
    try {
        const { id } = req.params;
        const { email, nombres, apellidos, rol, password } = req.body;

        const usuario = await UsuarioModel.findByIdAny(id);
        if (!usuario) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado',
            });
        }

        if (rol && !ROLES_VALIDOS.includes(rol)) {
            return res.status(400).json({
                success: false,
                message: 'Rol inválido',
            });
        }

        if (email && email !== usuario.email) {
            const existingEmail = await UsuarioModel.findByEmail(email);
            if (existingEmail) {
                return res.status(400).json({
                    success: false,
                    message: 'El email ya está registrado',
                });
            }
        }

        if (password && password.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'La contraseña debe tener al menos 6 caracteres',
            });
        }

        const updated = await UsuarioModel.update(id, { email, nombres, apellidos, rol, password });

        res.json({ success: true, data: updated, message: 'Usuario actualizado exitosamente' });
    } catch (error) {
        console.error('❌ Update usuario error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar el usuario',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const setActivo = async (req, res) => {
    try {
        const { id } = req.params;
        const { activo } = req.body;

        if (req.user.id === Number(id) && activo === false) {
            return res.status(400).json({
                success: false,
                message: 'No puedes desactivar tu propia cuenta',
            });
        }

        const usuario = await UsuarioModel.findByIdAny(id);
        if (!usuario) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado',
            });
        }

        const updated = await UsuarioModel.setActivo(id, activo);
        res.json({
            success: true,
            data: updated,
            message: activo ? 'Usuario activado' : 'Usuario desactivado',
        });
    } catch (error) {
        console.error('❌ Set activo usuario error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar el estado del usuario',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export default {
    getAll,
    getById,
    create,
    update,
    setActivo,
};