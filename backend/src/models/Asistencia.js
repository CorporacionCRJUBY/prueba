/**
 * ============================================
 * MODELO: ASISTENCIA
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';

class AsistenciaModel {
    static async findAll(filters = {}) {
        const { estudiante_id, curso_id, fecha_desde, fecha_hasta } = filters;
        let query = `
            SELECT a.*, 
                   c.nombre as curso_nombre,
                   CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre
            FROM asistencias a
            LEFT JOIN cursos c ON a.curso_id = c.id
            LEFT JOIN estudiantes est ON a.estudiante_id = est.id
            WHERE 1=1
        `;
        const params = [];

        if (estudiante_id) {
            query += ' AND a.estudiante_id = ?';
            params.push(estudiante_id);
        }
        if (curso_id) {
            query += ' AND a.curso_id = ?';
            params.push(curso_id);
        }
        if (fecha_desde) {
            query += ' AND a.fecha >= ?';
            params.push(fecha_desde);
        }
        if (fecha_hasta) {
            query += ' AND a.fecha <= ?';
            params.push(fecha_hasta);
        }

        query += ' ORDER BY a.fecha DESC';
        const [rows] = await promisePool.query(query, params);
        return rows;
    }

    static async findByEstudianteId(estudianteId) {
        const query = `
            SELECT a.*, 
                   c.nombre as curso_nombre,
                   c.id as curso_id
            FROM asistencias a
            LEFT JOIN cursos c ON a.curso_id = c.id
            WHERE a.estudiante_id = ?
            ORDER BY a.fecha DESC
        `;
        const [rows] = await promisePool.query(query, [estudianteId]);
        return rows;
    }

    static async findById(id) {
        const query = `
            SELECT a.*, 
                   c.nombre as curso_nombre
            FROM asistencias a
            LEFT JOIN cursos c ON a.curso_id = c.id
            WHERE a.id = ?
        `;
        const [rows] = await promisePool.query(query, [id]);
        return rows[0] || null;
    }

    static async findByEstudianteCursoFecha(estudianteId, cursoId, fecha) {
        const query = `
            SELECT * FROM asistencias 
            WHERE estudiante_id = ? AND curso_id = ? AND fecha = ?
        `;
        const [rows] = await promisePool.query(query, [estudianteId, cursoId, fecha]);
        return rows[0] || null;
    }

    static async create(data) {
        const { estudiante_id, curso_id, fecha, tipo, observaciones, justificacion } = data;
        const query = `
            INSERT INTO asistencias (estudiante_id, curso_id, fecha, tipo, observaciones, justificacion)
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        const [result] = await promisePool.query(query, [
            estudiante_id,
            curso_id,
            fecha || new Date().toISOString().split('T')[0],
            tipo || 'P',
            observaciones || null,
            justificacion || null,
        ]);
        return result.insertId;
    }

    static async update(id, data) {
        const fields = [];
        const params = [];

        ['fecha', 'tipo', 'observaciones', 'justificacion'].forEach((key) => {
            if (data[key] !== undefined) {
                fields.push(`${key} = ?`);
                params.push(data[key]);
            }
        });

        if (fields.length === 0) return this.findById(id);

        params.push(id);
        const query = `UPDATE asistencias SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`;
        await promisePool.query(query, params);
        return this.findById(id);
    }

    static async delete(id) {
        const [result] = await promisePool.query('DELETE FROM asistencias WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }

    static async getStatsByEstudiante(estudianteId) {
        const query = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN tipo = 'P' THEN 1 ELSE 0 END) as presentes,
                SUM(CASE WHEN tipo = 'FI' THEN 1 ELSE 0 END) as ausentes,
                SUM(CASE WHEN tipo = 'T' THEN 1 ELSE 0 END) as tardanzas,
                SUM(CASE WHEN tipo = 'FJ' THEN 1 ELSE 0 END) as justificados
            FROM asistencias
            WHERE estudiante_id = ?
        `;
        const [rows] = await promisePool.query(query, [estudianteId]);
        return rows[0] || { total: 0, presentes: 0, ausentes: 0, tardanzas: 0, justificados: 0 };
    }

    static async getStats() {
        const query = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN tipo = 'P' THEN 1 ELSE 0 END) as presentes,
                SUM(CASE WHEN tipo = 'FI' THEN 1 ELSE 0 END) as ausentes,
                SUM(CASE WHEN tipo = 'T' THEN 1 ELSE 0 END) as tardanzas,
                SUM(CASE WHEN tipo = 'FJ' THEN 1 ELSE 0 END) as justificados
            FROM asistencias
        `;
        const [rows] = await promisePool.query(query);
        return rows[0] || { total: 0, presentes: 0, ausentes: 0, tardanzas: 0, justificados: 0 };
    }

    static async getRecientes(limit = 10) {
        const query = `
            SELECT a.*, 
                   c.nombre as curso_nombre,
                   CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre
            FROM asistencias a
            LEFT JOIN cursos c ON a.curso_id = c.id
            LEFT JOIN estudiantes est ON a.estudiante_id = est.id
            ORDER BY a.fecha DESC
            LIMIT ?
        `;
        const [rows] = await promisePool.query(query, [Number(limit)]);
        return rows;
    }
}

export default AsistenciaModel;