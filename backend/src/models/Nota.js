/**
 * ============================================
 * MODELO: NOTA
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';

class NotaModel {
    static async findAll(filters = {}) {
        const { estudiante_id, curso_id, evaluacion_id } = filters;
        let query = `
            SELECT n.*, 
                   c.nombre as curso_nombre,
                   ev.nombre as evaluacion_nombre,
                   CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre
            FROM notas n
            LEFT JOIN evaluaciones ev ON n.evaluacion_id = ev.id
            LEFT JOIN cursos c ON ev.curso_id = c.id
            LEFT JOIN estudiantes est ON n.estudiante_id = est.id
            WHERE 1=1
        `;
        const params = [];

        if (estudiante_id) {
            query += ' AND n.estudiante_id = ?';
            params.push(estudiante_id);
        }
        if (curso_id) {
            query += ' AND ev.curso_id = ?';
            params.push(curso_id);
        }
        if (evaluacion_id) {
            query += ' AND n.evaluacion_id = ?';
            params.push(evaluacion_id);
        }

        query += ' ORDER BY n.created_at DESC';
        const [rows] = await promisePool.query(query, params);
        return rows;
    }

    static async findByEstudianteId(estudianteId) {
        const query = `
            SELECT n.*, 
                   c.nombre as curso_nombre,
                   ev.nombre as evaluacion_nombre,
                   ev.tipo as evaluacion_tipo,
                   ev.fecha_publicacion as evaluacion_fecha
            FROM notas n
            LEFT JOIN evaluaciones ev ON n.evaluacion_id = ev.id
            LEFT JOIN cursos c ON ev.curso_id = c.id
            WHERE n.estudiante_id = ?
            ORDER BY ev.fecha_publicacion DESC, n.created_at DESC
        `;
        const [rows] = await promisePool.query(query, [estudianteId]);
        return rows;
    }

    static async findById(id) {
        const query = `
            SELECT n.*, 
                   c.nombre as curso_nombre,
                   ev.nombre as evaluacion_nombre
            FROM notas n
            LEFT JOIN evaluaciones ev ON n.evaluacion_id = ev.id
            LEFT JOIN cursos c ON ev.curso_id = c.id
            WHERE n.id = ?
        `;
        const [rows] = await promisePool.query(query, [id]);
        return rows[0] || null;
    }

    static async findByEstudianteYEvaluacion(estudianteId, evaluacionId) {
        const query = 'SELECT * FROM notas WHERE estudiante_id = ? AND evaluacion_id = ?';
        const [rows] = await promisePool.query(query, [estudianteId, evaluacionId]);
        return rows[0] || null;
    }

    static async create(data) {
        const { estudiante_id, evaluacion_id, nota, nota_letra, estado, publicado, comentario } = data;
        const query = `
            INSERT INTO notas (estudiante_id, evaluacion_id, nota, nota_letra, estado, publicado, comentario)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        const [result] = await promisePool.query(query, [
            estudiante_id,
            evaluacion_id,
            nota,
            nota_letra || null,
            estado || 'REGISTRADA',
            publicado || false,
            comentario || null,
        ]);
        return result.insertId;
    }

    static async update(id, data) {
        const fields = [];
        const params = [];

        ['nota', 'nota_letra', 'estado', 'publicado', 'comentario'].forEach((key) => {
            if (data[key] !== undefined) {
                fields.push(`${key} = ?`);
                params.push(data[key]);
            }
        });

        if (fields.length === 0) return this.findById(id);

        params.push(id);
        const query = `UPDATE notas SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`;
        await promisePool.query(query, params);
        return this.findById(id);
    }

    /**
     * Crea la nota si no existe para ese estudiante+evaluación, o la
     * actualiza si ya existía (usado por el registro masivo de notas).
     */
    static async upsert(evaluacionId, estudianteId, { nota, comentario }) {
        const existing = await this.findByEstudianteYEvaluacion(estudianteId, evaluacionId);
        if (existing) {
            return this.update(existing.id, { nota, comentario, estado: 'REGISTRADA' });
        }
        const id = await this.create({
            estudiante_id: estudianteId,
            evaluacion_id: evaluacionId,
            nota,
            comentario,
            estado: 'REGISTRADA',
        });
        return this.findById(id);
    }

    static async delete(id) {
        const [result] = await promisePool.query('DELETE FROM notas WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }

    static async getPromedioByEstudiante(estudianteId) {
        const query = `
            SELECT AVG(nota) as promedio
            FROM notas
            WHERE estudiante_id = ? AND nota IS NOT NULL
        `;
        const [rows] = await promisePool.query(query, [estudianteId]);
        return rows[0]?.promedio || null;
    }
}

export default NotaModel;