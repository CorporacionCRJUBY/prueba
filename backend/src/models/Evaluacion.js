/**
 * ============================================
 * MODELO: EVALUACIÓN
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';

class EvaluacionModel {
    static async findAll(filters = {}) {
        let query = `
            SELECT e.*, 
                   c.nombre as curso_nombre,
                   d.nombres as docente_nombres,
                   d.apellidos as docente_apellidos
            FROM evaluaciones e
            LEFT JOIN cursos c ON e.curso_id = c.id
            LEFT JOIN docentes d ON c.docente_id = d.id
            WHERE e.activo = 1
        `;
        const params = [];

        if (filters.curso_id) {
            query += ' AND e.curso_id = ?';
            params.push(filters.curso_id);
        }

        if (filters.estado) {
            query += ' AND e.estado = ?';
            params.push(filters.estado);
        }

        if (filters.tipo) {
            query += ' AND e.tipo = ?';
            params.push(filters.tipo);
        }

        query += ' ORDER BY e.fecha_publicacion DESC';

        const [rows] = await promisePool.query(query, params);
        return rows;
    }

    static async findById(id) {
        const query = `
            SELECT e.*, 
                   c.nombre as curso_nombre,
                   d.nombres as docente_nombres,
                   d.apellidos as docente_apellidos
            FROM evaluaciones e
            LEFT JOIN cursos c ON e.curso_id = c.id
            LEFT JOIN docentes d ON c.docente_id = d.id
            WHERE e.id = ? AND e.activo = 1
        `;
        const [rows] = await promisePool.query(query, [id]);
        return rows[0] || null;
    }

    static async findByCodigo(codigo) {
        const query = 'SELECT * FROM evaluaciones WHERE codigo = ? AND activo = 1';
        const [rows] = await promisePool.query(query, [codigo]);
        return rows[0] || null;
    }

    static async create(data) {
        const {
            codigo,
            nombre,
            descripcion,
            curso_id,
            tipo,
            ponderacion,
            puntaje_maximo,
            fecha_publicacion,
            fecha_cierre,
        } = data;

        const query = `
            INSERT INTO evaluaciones 
            (codigo, nombre, descripcion, curso_id, tipo, ponderacion, 
             puntaje_maximo, fecha_publicacion, fecha_cierre)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const [result] = await promisePool.query(query, [
            codigo,
            nombre,
            descripcion,
            curso_id,
            tipo || 'PRACTICA',
            ponderacion || 1.0,
            puntaje_maximo || 20.0,
            fecha_publicacion,
            fecha_cierre,
        ]);
        return result.insertId;
    }

    static async update(id, data) {
        const fields = [];
        const values = [];

        const allowedFields = [
            'nombre',
            'descripcion',
            'tipo',
            'ponderacion',
            'puntaje_maximo',
            'fecha_publicacion',
            'fecha_cierre',
            'estado',
        ];

        allowedFields.forEach((field) => {
            if (data[field] !== undefined) {
                fields.push(`${field} = ?`);
                values.push(data[field]);
            }
        });

        if (fields.length === 0) return false;

        values.push(id);
        const query = `UPDATE evaluaciones SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND activo = 1`;
        const [result] = await promisePool.query(query, values);
        return result.affectedRows > 0;
    }

    static async delete(id) {
        const query = 'UPDATE evaluaciones SET activo = 0 WHERE id = ?';
        const [result] = await promisePool.query(query, [id]);
        return result.affectedRows > 0;
    }

    static async publicar(id) {
        const query = 'UPDATE evaluaciones SET estado = "PUBLICADA", fecha_publicacion = NOW() WHERE id = ?';
        const [result] = await promisePool.query(query, [id]);
        return result.affectedRows > 0;
    }

    static async getNotas(id) {
        const query = `
            SELECT n.*, 
                   e.nombres as estudiante_nombres,
                   e.apellidos as estudiante_apellidos,
                   e.codigo as estudiante_codigo
            FROM notas n
            LEFT JOIN estudiantes e ON n.estudiante_id = e.id
            WHERE n.evaluacion_id = ? AND n.estado = 'REGISTRADA'
            ORDER BY e.apellidos, e.nombres
        `;
        const [rows] = await promisePool.query(query, [id]);
        return rows;
    }
}

export default EvaluacionModel;