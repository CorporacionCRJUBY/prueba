/**
 * ============================================
 * MODELO: DOCENTE
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';

class DocenteModel {
    static async findAll(filters = {}) {
        let query = `
            SELECT d.*, 
                   COUNT(c.id) as cursos_asignados
            FROM docentes d
            LEFT JOIN cursos c ON d.id = c.docente_id AND c.activo = 1
            WHERE d.activo = 1
        `;
        const params = [];

        if (filters.search) {
            query += ' AND (d.nombres LIKE ? OR d.apellidos LIKE ? OR d.codigo LIKE ? OR d.numero_documento LIKE ?)';
            params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
        }

        if (filters.especialidad) {
            query += ' AND d.especialidad = ?';
            params.push(filters.especialidad);
        }

        if (filters.estado) {
            query += ' AND d.estado = ?';
            params.push(filters.estado);
        }

        query += ' GROUP BY d.id ORDER BY d.apellidos, d.nombres';

        const [rows] = await promisePool.query(query, params);
        return rows;
    }

    static async findById(id) {
        const query = `
            SELECT d.*, 
                   COUNT(c.id) as cursos_asignados
            FROM docentes d
            LEFT JOIN cursos c ON d.id = c.docente_id AND c.activo = 1
            WHERE d.id = ? AND d.activo = 1
            GROUP BY d.id
        `;
        const [rows] = await promisePool.query(query, [id]);
        return rows[0] || null;
    }

    static async findByCodigo(codigo) {
        const query = 'SELECT * FROM docentes WHERE codigo = ? AND activo = 1';
        const [rows] = await promisePool.query(query, [codigo]);
        return rows[0] || null;
    }

    static async getNextCodigo(year = new Date().getFullYear()) {
        const prefix = `DOC-${year}-`;
        const [rows] = await promisePool.query(
            `SELECT codigo FROM docentes
             WHERE codigo LIKE ?
             ORDER BY CAST(SUBSTRING(codigo, LENGTH(?) + 1) AS UNSIGNED) DESC
             LIMIT 1`,
            [`${prefix}%`, prefix]
        );

        let siguienteNumero = 1;
        if (rows.length > 0) {
            const match = rows[0].codigo.match(/(\d+)$/);
            if (match) {
                siguienteNumero = parseInt(match[1], 10) + 1;
            }
        }

        return `${prefix}${String(siguienteNumero).padStart(4, '0')}`;
    }

    static async create(data) {
        const {
            codigo,
            nombres,
            apellidos,
            fecha_nacimiento,
            tipo_documento,
            numero_documento,
            direccion,
            telefono,
            email,
            especialidad,
            fecha_ingreso,
        } = data;

        const query = `
            INSERT INTO docentes 
            (codigo, nombres, apellidos, fecha_nacimiento, tipo_documento, 
             numero_documento, direccion, telefono, email, especialidad, fecha_ingreso)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const [result] = await promisePool.query(query, [
            codigo,
            nombres,
            apellidos,
            fecha_nacimiento,
            tipo_documento || 'DNI',
            numero_documento,
            direccion,
            telefono,
            email,
            especialidad,
            fecha_ingreso || new Date().toISOString().split('T')[0],
        ]);
        return result.insertId;
    }

    static async update(id, data) {
        const fields = [];
        const values = [];

        const allowedFields = [
            'nombres',
            'apellidos',
            'fecha_nacimiento',
            'tipo_documento',
            'numero_documento',
            'direccion',
            'telefono',
            'email',
            'especialidad',
            'estado',
            'foto_url',
        ];

        allowedFields.forEach((field) => {
            if (data[field] !== undefined) {
                fields.push(`${field} = ?`);
                values.push(data[field]);
            }
        });

        if (fields.length === 0) return false;

        values.push(id);
        const query = `UPDATE docentes SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND activo = 1`;
        const [result] = await promisePool.query(query, values);
        return result.affectedRows > 0;
    }

    static async delete(id) {
        const query = 'UPDATE docentes SET activo = 0 WHERE id = ?';
        const [result] = await promisePool.query(query, [id]);
        return result.affectedRows > 0;
    }

    static async updateFoto(id, fotoUrl) {
        const query = 'UPDATE docentes SET foto_url = ?, updated_at = NOW() WHERE id = ?';
        const [result] = await promisePool.query(query, [fotoUrl, id]);
        return result.affectedRows > 0;
    }

    static async getStats() {
        const query = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN estado = 'ACTIVO' THEN 1 ELSE 0 END) as activos,
                SUM(CASE WHEN estado = 'INACTIVO' THEN 1 ELSE 0 END) as inactivos
            FROM docentes
            WHERE activo = 1
        `;
        const [rows] = await promisePool.query(query);
        return rows[0] || { total: 0, activos: 0, inactivos: 0 };
    }

    static async getCursos(id) {
        const query = `
            SELECT c.*, g.nombre as grado_nombre
            FROM cursos c
            LEFT JOIN grados g ON c.grado_id = g.id
            WHERE c.docente_id = ? AND c.activo = 1
        `;
        const [rows] = await promisePool.query(query, [id]);
        return rows;
    }
}

export default DocenteModel;