/**
 * ============================================
 * MODELO: CURSO
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';

class CursoModel {
    static async findAll(filters = {}) {
        let query = `
            SELECT c.*, 
                   g.nombre as grado_nombre,
                   d.nombres as docente_nombres,
                   d.apellidos as docente_apellidos
            FROM cursos c
            LEFT JOIN grados g ON c.grado_id = g.id
            LEFT JOIN docentes d ON c.docente_id = d.id
            WHERE c.activo = 1
        `;
        const params = [];

        if (filters.search) {
            query += ' AND (c.nombre LIKE ? OR c.codigo LIKE ?)';
            params.push(`%${filters.search}%`, `%${filters.search}%`);
        }

        if (filters.grado_id) {
            query += ' AND c.grado_id = ?';
            params.push(filters.grado_id);
        }

        if (filters.docente_id) {
            query += ' AND c.docente_id = ?';
            params.push(filters.docente_id);
        }

        query += ' ORDER BY c.nombre';

        const [rows] = await promisePool.query(query, params);
        return rows;
    }

    static async findById(id) {
        const query = `
            SELECT c.*, 
                   g.nombre as grado_nombre,
                   d.nombres as docente_nombres,
                   d.apellidos as docente_apellidos
            FROM cursos c
            LEFT JOIN grados g ON c.grado_id = g.id
            LEFT JOIN docentes d ON c.docente_id = d.id
            WHERE c.id = ? AND c.activo = 1
        `;
        const [rows] = await promisePool.query(query, [id]);
        return rows[0] || null;
    }

    static async findByCodigo(codigo) {
        const query = 'SELECT * FROM cursos WHERE codigo = ? AND activo = 1';
        const [rows] = await promisePool.query(query, [codigo]);
        return rows[0] || null;
    }

    static async create(data) {
        const { codigo, nombre, descripcion, horas_semanales, grado_id, docente_id } = data;

        const query = `
            INSERT INTO cursos (codigo, nombre, descripcion, horas_semanales, grado_id, docente_id)
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        const [result] = await promisePool.query(query, [
            codigo,
            nombre,
            descripcion,
            horas_semanales || 4,
            grado_id,
            docente_id,
        ]);
        return result.insertId;
    }

    static async update(id, data) {
        const fields = [];
        const values = [];

        const allowedFields = ['nombre', 'descripcion', 'horas_semanales', 'grado_id', 'docente_id'];

        allowedFields.forEach((field) => {
            if (data[field] !== undefined) {
                fields.push(`${field} = ?`);
                values.push(data[field]);
            }
        });

        if (fields.length === 0) return false;

        values.push(id);
        const query = `UPDATE cursos SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND activo = 1`;
        const [result] = await promisePool.query(query, values);
        return result.affectedRows > 0;
    }

    static async delete(id) {
        const query = 'UPDATE cursos SET activo = 0 WHERE id = ?';
        const [result] = await promisePool.query(query, [id]);
        return result.affectedRows > 0;
    }

    static async getStats() {
        const query = `
            SELECT 
                COUNT(*) as total,
                SUM(horas_semanales) as total_horas
            FROM cursos
            WHERE activo = 1
        `;
        const [rows] = await promisePool.query(query);
        return rows[0] || { total: 0, total_horas: 0 };
    }

    static async getEstudiantes(id) {
        const query = `
            SELECT e.*, 
                   g.nombre as grado_nombre,
                   s.nombre as seccion_nombre,
                   s.letra as seccion_letra
            FROM estudiantes e
            LEFT JOIN grados g ON e.grado_id = g.id
            LEFT JOIN secciones s ON e.seccion_id = s.id
            WHERE e.grado_id = (SELECT grado_id FROM cursos WHERE id = ?)
            AND e.activo = 1
        `;
        const [rows] = await promisePool.query(query, [id]);
        return rows;
    }
}

export default CursoModel;