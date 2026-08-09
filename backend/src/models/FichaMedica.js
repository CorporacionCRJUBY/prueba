/**
 * ============================================
 * MODELO: FICHA MÉDICA
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';

class FichaMedicaModel {
    static async findByEstudianteId(estudianteId) {
        const query = `
            SELECT fm.*,
                   e.nombres as estudiante_nombres,
                   e.apellidos as estudiante_apellidos
            FROM fichas_medicas fm
            LEFT JOIN estudiantes e ON fm.estudiante_id = e.id
            WHERE fm.estudiante_id = ?
        `;
        const [rows] = await promisePool.query(query, [estudianteId]);
        return rows[0] || null;
    }

    static async upsert(estudianteId, data) {
        const existing = await this.findByEstudianteId(estudianteId);

        const fields = {
            tipo_sangre: data.tipo_sangre || null,
            alergias: data.alergias || null,
            condiciones_medicas: data.condiciones_medicas || null,
            medicamentos_actuales: data.medicamentos_actuales || null,
            discapacidades: data.discapacidades || null,
            contacto_emergencia_nombre: data.contacto_emergencia_nombre || null,
            contacto_emergencia_telefono: data.contacto_emergencia_telefono || null,
            contacto_emergencia_relacion: data.contacto_emergencia_relacion || null,
            seguro_medico: data.seguro_medico || null,
            numero_poliza: data.numero_poliza || null,
            medico_tratante: data.medico_tratante || null,
            telefono_medico: data.telefono_medico || null,
            observaciones: data.observaciones || null,
        };

        if (existing) {
            const setClauses = Object.keys(fields)
                .map((k) => `${k} = ?`)
                .join(', ');
            const values = [...Object.values(fields), estudianteId];
            await promisePool.query(
                `UPDATE fichas_medicas SET ${setClauses}, updated_at = NOW() WHERE estudiante_id = ?`,
                values
            );
            return this.findByEstudianteId(estudianteId);
        }

        const columns = ['estudiante_id', ...Object.keys(fields)];
        const values = [estudianteId, ...Object.values(fields)];
        const placeholders = columns.map(() => '?').join(', ');
        await promisePool.query(
            `INSERT INTO fichas_medicas (${columns.join(', ')}) VALUES (${placeholders})`,
            values
        );
        return this.findByEstudianteId(estudianteId);
    }

    static async delete(estudianteId) {
        const [result] = await promisePool.query(
            'DELETE FROM fichas_medicas WHERE estudiante_id = ?',
            [estudianteId]
        );
        return result.affectedRows > 0;
    }
}

export default FichaMedicaModel;