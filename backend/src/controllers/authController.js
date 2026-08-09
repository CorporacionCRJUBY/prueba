/**
 * ============================================
 * CONTROLADOR: AUTENTICACIÓN
 * ============================================
 */

import UsuarioModel from '../models/Usuario.js';
import { generateToken, generateRefreshToken } from '../utils/jwt.js';
import { validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import { promisePool } from '../config/database.js';

export const login = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Error de validación',
                errors: errors.array(),
            });
        }

        const { username, password } = req.body;

        // 🔥 Buscar por username o email
        const user = await UsuarioModel.findByUsernameOrEmail(username);
        
        if (!user) {
            console.log('❌ Usuario no encontrado:', username);
            return res.status(401).json({
                success: false,
                message: 'Credenciales inválidas',
            });
        }

        const isValid = await UsuarioModel.validatePassword(password, user.password);
        if (!isValid) {
            console.log('❌ Contraseña incorrecta para:', username);
            return res.status(401).json({
                success: false,
                message: 'Credenciales inválidas',
            });
        }

        await UsuarioModel.updateLastLogin(user.id);

        const token = generateToken({ id: user.id, username: user.username, rol: user.rol });
        const refreshToken = generateRefreshToken({ id: user.id });

        const { password: _, ...userData } = user;

        console.log('✅ Login exitoso:', username);

        res.json({
            success: true,
            data: {
                user: userData,
                token,
                refreshToken,
            },
        });
    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al iniciar sesión',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const me = async (req, res) => {
    try {
        const user = await UsuarioModel.findById(req.user.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado',
            });
        }

        res.json({
            success: true,
            data: user,
        });
    } catch (error) {
        console.error('❌ Me error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener usuario',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const register = async (req, res) => {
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

        const id = await UsuarioModel.create({
            username,
            email,
            password,
            nombres,
            apellidos,
            rol: rol || 'ADMIN',
        });

        const user = await UsuarioModel.findById(id);

        res.status(201).json({
            success: true,
            data: user,
            message: 'Usuario creado exitosamente',
        });
    } catch (error) {
        console.error('❌ Register error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al registrar usuario',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Debe proporcionar la contraseña actual y la nueva contraseña',
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'La nueva contraseña debe tener al menos 6 caracteres',
            });
        }

        const user = await UsuarioModel.findByUsername(req.user.username);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado',
            });
        }

        const isValid = await UsuarioModel.validatePassword(currentPassword, user.password);
        if (!isValid) {
            return res.status(401).json({
                success: false,
                message: 'Contraseña actual incorrecta',
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await promisePool.query('UPDATE usuarios SET password = ? WHERE id = ?', [hashedPassword, user.id]);

        res.json({
            success: true,
            message: 'Contraseña actualizada exitosamente',
        });
    } catch (error) {
        console.error('❌ Change password error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al cambiar contraseña',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const updateProfile = async (req, res) => {
    try {
        const { nombres, apellidos, email, foto_url } = req.body;

        if (!nombres || !apellidos || !email) {
            return res.status(400).json({
                success: false,
                message: 'Nombres, apellidos y email son requeridos',
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'El email no es válido',
            });
        }

        // Verificar que el email no esté en uso por otro usuario
        const [existing] = await promisePool.query(
            'SELECT id FROM usuarios WHERE email = ? AND id != ?',
            [email, req.user.id]
        );
        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'El email ya está en uso por otro usuario',
            });
        }

        await UsuarioModel.update(req.user.id, { nombres, apellidos, email, foto_url });
        const updatedUser = await UsuarioModel.findById(req.user.id);

        res.json({
            success: true,
            data: updatedUser,
            message: 'Perfil actualizado exitosamente',
        });
    } catch (error) {
        console.error('❌ Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar el perfil',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const logout = async (req, res) => {
    try {
        res.json({
            success: true,
            message: 'Sesión cerrada exitosamente',
        });
    } catch (error) {
        console.error('❌ Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al cerrar sesión',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export default {
    login,
    me,
    register,
    changePassword,
    updateProfile,
    logout,
};