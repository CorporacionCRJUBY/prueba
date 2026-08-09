/**
 * ============================================
 * MODELO: USUARIO
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';
import bcrypt from 'bcryptjs';

class UsuarioModel {
    static async findAll({ search = '', rol = '', page = 1, limit = 20 } = {}) {
        const offset = (page - 1) * limit;
        const conditions = [];
        const params = [];

        if (search) {
            conditions.push('(username LIKE ? OR email LIKE ? OR nombres LIKE ? OR apellidos LIKE ?)');
            params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
        }
        if (rol) {
            conditions.push('rol = ?');
            params.push(rol);
        }

        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

        const [rows] = await promisePool.query(
            `SELECT id, username, email, nombres, apellidos, rol, foto_url, ultimo_login, activo, created_at
             FROM usuarios ${where}
             ORDER BY created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, Number(limit), Number(offset)]
        );

        const [countRows] = await promisePool.query(`SELECT COUNT(*) as total FROM usuarios ${where}`, params);

        return {
            data: rows,
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total: countRows[0].total,
                pages: Math.ceil(countRows[0].total / limit),
            },
        };
    }

    static async findByIdAny(id) {
        const query =
            'SELECT id, username, email, nombres, apellidos, rol, foto_url, ultimo_login, activo, created_at FROM usuarios WHERE id = ?';
        const [rows] = await promisePool.query(query, [id]);
        return rows[0] || null;
    }

    // 🔥 NUEVO: Buscar por username o email (para login) — usa DB real
    static async findByUsernameOrEmail(identifier) {
        const query = 'SELECT * FROM usuarios WHERE (username = ? OR email = ?) AND activo = 1';
        const [rows] = await promisePool.query(query, [identifier, identifier]);
        return rows[0] || null;
    }

    static async findByUsername(username) {
        const query = 'SELECT * FROM usuarios WHERE username = ? AND activo = 1';
        const [rows] = await promisePool.query(query, [username]);
        return rows[0] || null;
    }

    static async findByEmail(email) {
        const query = 'SELECT * FROM usuarios WHERE email = ? AND activo = 1';
        const [rows] = await promisePool.query(query, [email]);
        return rows[0] || null;
    }

    static async findById(id) {
        const query =
            'SELECT id, username, email, nombres, apellidos, rol, foto_url, ultimo_login FROM usuarios WHERE id = ? AND activo = 1';
        const [rows] = await promisePool.query(query, [id]);
        return rows[0] || null;
    }

    static async create(data) {
        const { username, email, password, nombres, apellidos, rol } = data;
        const hashedPassword = await bcrypt.hash(password, 10);

        const query = `
            INSERT INTO usuarios (username, email, password, nombres, apellidos, rol)
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        const [result] = await promisePool.query(query, [
            username,
            email,
            hashedPassword,
            nombres,
            apellidos,
            rol || 'ADMIN',
        ]);
        return result.insertId;
    }

    static async update(id, data) {
        const fields = [];
        const params = [];

        ['email', 'nombres', 'apellidos', 'rol', 'foto_url'].forEach((key) => {
            if (data[key] !== undefined) {
                fields.push(`${key} = ?`);
                params.push(data[key]);
            }
        });

        if (data.password) {
            const hashedPassword = await bcrypt.hash(data.password, 10);
            fields.push('password = ?');
            params.push(hashedPassword);
        }

        if (fields.length === 0) return this.findByIdAny(id);

        params.push(id);
        await promisePool.query(`UPDATE usuarios SET ${fields.join(', ')} WHERE id = ?`, params);
        return this.findByIdAny(id);
    }

    static async setActivo(id, activo) {
        await promisePool.query('UPDATE usuarios SET activo = ? WHERE id = ?', [activo ? 1 : 0, id]);
        return this.findByIdAny(id);
    }

    static async updateLastLogin(id) {
        const query = 'UPDATE usuarios SET ultimo_login = NOW() WHERE id = ?';
        await promisePool.query(query, [id]);
    }

    static async validatePassword(plainPassword, hashedPassword) {
        return bcrypt.compare(plainPassword, hashedPassword);
    }
}

export default UsuarioModel;