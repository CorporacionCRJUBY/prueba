/**
 * ============================================
 * MODELO: HORARIO
 * ============================================
 * Gestión de horarios de clases por estudiante.
 */

import { promisePool } from '../config/database.js';

const DIAS_ORDEN = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];

class HorarioModel {
    static async findByEstudianteId(estudianteId) {
        const query = `
            SELECT h.*, c.nombre as curso_nombre, c.codigo as curso_codigo
            FROM horarios h
            LEFT JOIN cursos c ON h.curso_id = c.id
            WHERE h.estudiante_id = ? AND h.activo = 1
            ORDER BY FIELD(h.dia_semana, ${DIAS_ORDEN.map(() => '?').join(',')}), h.hora_inicio
        `;
        const [rows] = await promisePool.query(query, [estudianteId, ...DIAS_ORDEN]);
        return rows;
    }

    static async findById(id) {
        const query = `
            SELECT h.*, c.nombre as curso_nombre
            FROM horarios h
            LEFT JOIN cursos c ON h.curso_id = c.id
            WHERE h.id = ? AND h.activo = 1
        `;
        const [rows] = await promisePool.query(query, [id]);
        return rows[0] || null;
    }

    static async create(estudianteId, data) {
        const {
            curso_id,
            dia_semana,
            hora_inicio,
            hora_fin,
            aula,
            docente_nombre,
            observaciones,
        } = data;

        const query = `
            INSERT INTO horarios (estudiante_id, curso_id, dia_semana, hora_inicio, hora_fin, aula, docente_nombre, observaciones, activo)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
        `;
        const [result] = await promisePool.query(query, [
            estudianteId,
            curso_id || null,
            dia_semana,
            hora_inicio,
            hora_fin,
            aula || null,
            docente_nombre || null,
            observaciones || null,
        ]);
        return result.insertId;
    }

    static async update(id, data) {
        const fields = [];
        const values = [];

        const allowedFields = [
            'curso_id',
            'dia_semana',
            'hora_inicio',
            'hora_fin',
            'aula',
            'docente_nombre',
            'observaciones',
        ];

        allowedFields.forEach((field) => {
            if (data[field] !== undefined) {
                fields.push(`${field} = ?`);
                values.push(data[field]);
            }
        });

        if (fields.length === 0) return false;

        values.push(id);
        const query = `UPDATE horarios SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND activo = 1`;
        const [result] = await promisePool.query(query, values);
        return result.affectedRows > 0;
    }

    static async delete(id) {
        const query = 'UPDATE horarios SET activo = 0 WHERE id = ?';
        const [result] = await promisePool.query(query, [id]);
        return result.affectedRows > 0;
    }
}

export default HorarioModel;
