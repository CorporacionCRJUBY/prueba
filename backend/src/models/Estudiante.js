/**
 * ============================================
 * MODELO: ESTUDIANTE
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';

class EstudianteModel {
    static async findAll(filters = {}) {
        let query = `
            SELECT e.*, 
                   g.nombre as grado_nombre, 
                   s.nombre as seccion_nombre,
                   s.letra as seccion_letra,
                   sc.nombre as sucursal_nombre,
                   sc.zona as sucursal_zona
            FROM estudiantes e
            LEFT JOIN grados g ON e.grado_id = g.id
            LEFT JOIN secciones s ON e.seccion_id = s.id
            LEFT JOIN sucursales sc ON e.sucursal_id = sc.id
            WHERE e.activo = 1
        `;
        const params = [];

        if (filters.search) {
            query +=
                ' AND (e.nombres LIKE ? OR e.apellidos LIKE ? OR e.codigo LIKE ? OR e.numero_documento LIKE ?)';
            params.push(
                `%${filters.search}%`,
                `%${filters.search}%`,
                `%${filters.search}%`,
                `%${filters.search}%`
            );
        }

        if (filters.grado_id) {
            query += ' AND e.grado_id = ?';
            params.push(filters.grado_id);
        }

        if (filters.estado) {
            query += ' AND e.estado = ?';
            params.push(filters.estado);
        }

        query += ' ORDER BY e.apellidos, e.nombres';

        if (filters.limit) {
            query += ' LIMIT ? OFFSET ?';
            params.push(filters.limit, filters.offset || 0);
        }

        const [rows] = await promisePool.query(query, params);
        return rows;
    }

    static async count(filters = {}) {
        let query = 'SELECT COUNT(*) as total FROM estudiantes e WHERE e.activo = 1';
        const params = [];

        if (filters.search) {
            query += ' AND (e.nombres LIKE ? OR e.apellidos LIKE ? OR e.codigo LIKE ?)';
            params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
        }

        if (filters.grado_id) {
            query += ' AND e.grado_id = ?';
            params.push(filters.grado_id);
        }

        if (filters.estado) {
            query += ' AND e.estado = ?';
            params.push(filters.estado);
        }

        const [rows] = await promisePool.query(query, params);
        return rows[0].total;
    }

    static async findById(id) {
        try {
            const query = `
                SELECT e.*, 
                       g.nombre as grado_nombre, 
                       s.nombre as seccion_nombre,
                       s.letra as seccion_letra,
                       sc.nombre as sucursal_nombre,
                       sc.zona as sucursal_zona
                FROM estudiantes e
                LEFT JOIN grados g ON e.grado_id = g.id
                LEFT JOIN secciones s ON e.seccion_id = s.id
                LEFT JOIN sucursales sc ON e.sucursal_id = sc.id
                WHERE e.id = ? AND e.activo = 1
            `;

            const [rows] = await promisePool.query(query, [id]);

            if (rows.length === 0) {
                return null;
            }

            return rows[0];
        } catch (error) {
            console.error('❌ Model - Error en findById:', error);
            throw error;
        }
    }

    static async findByCodigo(codigo) {
        const query = 'SELECT * FROM estudiantes WHERE codigo = ? AND activo = 1';
        const [rows] = await promisePool.query(query, [codigo]);
        return rows[0] || null;
    }

    static async getNextCodigo(year = new Date().getFullYear()) {
        const prefix = `EST-${year}-`;
        const [rows] = await promisePool.query(
            `SELECT codigo FROM estudiantes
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

    static async findByDocumento(documento) {
        const query = 'SELECT * FROM estudiantes WHERE numero_documento = ? AND activo = 1';
        const [rows] = await promisePool.query(query, [documento]);
        return rows[0] || null;
    }

    /**
     * Busca estudiantes por número de documento del encargado/tutor.
     * Devuelve todos los estudiantes asociados a ese tutor.
     */
    static async findByEncargadoDocumento(documento) {
        const query = `
            SELECT e.*, 
                   g.nombre as grado_nombre, 
                   s.nombre as seccion_nombre,
                   s.letra as seccion_letra,
                   sc.nombre as sucursal_nombre,
                   sc.zona as sucursal_zona
            FROM estudiantes e
            LEFT JOIN grados g ON e.grado_id = g.id
            LEFT JOIN secciones s ON e.seccion_id = s.id
            LEFT JOIN sucursales sc ON e.sucursal_id = sc.id
            WHERE e.encargado_documento_numero = ? AND e.activo = 1
            ORDER BY e.apellidos, e.nombres
        `;
        const [rows] = await promisePool.query(query, [documento]);
        return rows;
    }

    /**
     * Busca estudiantes cuyo encargado coincide con un término de búsqueda
     * (nombre, apellido, documento o teléfono).
     */
    static async searchTutores(search) {
        const term = `%${search}%`;
        const query = `
            SELECT DISTINCT
                e.encargado_nombre,
                e.encargado_apellidos,
                e.encargado_parentesco,
                e.encargado_telefono,
                e.encargado_email,
                e.encargado_direccion,
                e.encargado_ocupacion,
                e.encargado_documento_tipo,
                e.encargado_documento_numero
            FROM estudiantes e
            WHERE e.activo = 1
              AND (
                e.encargado_nombre LIKE ? OR
                e.encargado_apellidos LIKE ? OR
                e.encargado_documento_numero LIKE ? OR
                e.encargado_telefono LIKE ? OR
                e.encargado_email LIKE ?
              )
            ORDER BY e.encargado_apellidos, e.encargado_nombre
            LIMIT 50
        `;
        const [rows] = await promisePool.query(query, [term, term, term, term, term]);
        return rows;
    }

    static async create(data) {
        const {
            codigo,
            nombres,
            apellidos,
            fecha_nacimiento,
            genero,
            tipo_documento,
            numero_documento,
            direccion,
            telefono,
            email,
            fecha_ingreso,
            grado_id,
            seccion_id,
            lugar_nacimiento,
            nacionalidad,
            idioma_domicilio,
            padre_nombre,
            padre_apellidos,
            padre_telefono,
            padre_email,
            padre_ocupacion,
            madre_nombre,
            madre_apellidos,
            madre_telefono,
            madre_email,
            madre_ocupacion,
            encargado_nombre,
            encargado_apellidos,
            encargado_parentesco,
            encargado_telefono,
            encargado_email,
            encargado_direccion,
            encargado_ocupacion,
            encargado_documento_tipo,
            encargado_documento_numero,
            encargado_foto_frontal,
            encargado_foto_posterior,
            sucursal_id,
            observaciones_generales,
        } = data;

        const query = `
            INSERT INTO estudiantes 
            (codigo, nombres, apellidos, fecha_nacimiento, genero, tipo_documento, 
             numero_documento, direccion, telefono, email, fecha_ingreso, grado_id, seccion_id,
             lugar_nacimiento, nacionalidad, idioma_domicilio,
             padre_nombre, padre_apellidos, padre_telefono, padre_email, padre_ocupacion,
             madre_nombre, madre_apellidos, madre_telefono, madre_email, madre_ocupacion,
             encargado_nombre, encargado_apellidos, encargado_parentesco, encargado_telefono, encargado_email,
             encargado_direccion, encargado_ocupacion, encargado_documento_tipo, encargado_documento_numero,
             encargado_foto_frontal, encargado_foto_posterior, sucursal_id,
             observaciones_generales)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const [result] = await promisePool.query(query, [
            codigo,
            nombres,
            apellidos,
            fecha_nacimiento,
            genero,
            tipo_documento || 'DNI',
            numero_documento,
            direccion,
            telefono,
            email,
            fecha_ingreso || new Date().toISOString().split('T')[0],
            grado_id,
            seccion_id,
            lugar_nacimiento || null,
            nacionalidad || 'Peruana',
            idioma_domicilio || null,
            padre_nombre || null,
            padre_apellidos || null,
            padre_telefono || null,
            padre_email || null,
            padre_ocupacion || null,
            madre_nombre || null,
            madre_apellidos || null,
            madre_telefono || null,
            madre_email || null,
            madre_ocupacion || null,
            encargado_nombre || null,
            encargado_apellidos || null,
            encargado_parentesco || null,
            encargado_telefono || null,
            encargado_email || null,
            encargado_direccion || null,
            encargado_ocupacion || null,
            encargado_documento_tipo || null,
            encargado_documento_numero || null,
            encargado_foto_frontal || null,
            encargado_foto_posterior || null,
            sucursal_id || null,
            observaciones_generales || null,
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
            'genero',
            'tipo_documento',
            'numero_documento',
            'direccion',
            'telefono',
            'email',
            'estado',
            'grado_id',
            'seccion_id',
            'foto_url',
            'lugar_nacimiento',
            'nacionalidad',
            'idioma_domicilio',
            'padre_nombre',
            'padre_apellidos',
            'padre_telefono',
            'padre_email',
            'padre_ocupacion',
            'madre_nombre',
            'madre_apellidos',
            'madre_telefono',
            'madre_email',
            'madre_ocupacion',
            'encargado_nombre',
            'encargado_apellidos',
            'encargado_parentesco',
            'encargado_telefono',
            'encargado_email',
            'encargado_direccion',
            'encargado_ocupacion',
            'encargado_documento_tipo',
            'encargado_documento_numero',
            'encargado_foto_frontal',
            'encargado_foto_posterior',
            'sucursal_id',
            'observaciones_generales',
        ];

        allowedFields.forEach((field) => {
            if (data[field] !== undefined) {
                fields.push(`${field} = ?`);
                values.push(data[field]);
            }
        });

        if (fields.length === 0) return false;

        values.push(id);
        const query = `UPDATE estudiantes SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND activo = 1`;
        const [result] = await promisePool.query(query, values);
        return result.affectedRows > 0;
    }

    static async delete(id) {
        const query = 'UPDATE estudiantes SET activo = 0 WHERE id = ?';
        const [result] = await promisePool.query(query, [id]);
        return result.affectedRows > 0;
    }

    static async updateFoto(id, fotoUrl) {
        const query = 'UPDATE estudiantes SET foto_url = ?, updated_at = NOW() WHERE id = ?';
        const [result] = await promisePool.query(query, [fotoUrl, id]);
        return result.affectedRows > 0;
    }

    static async getStats() {
        const query = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN estado = 'ACTIVO' THEN 1 ELSE 0 END) as activos,
                SUM(CASE WHEN estado = 'INACTIVO' THEN 1 ELSE 0 END) as inactivos,
                SUM(CASE WHEN estado = 'EGRESADO' THEN 1 ELSE 0 END) as egresados,
                SUM(CASE WHEN estado = 'RETIRADO' THEN 1 ELSE 0 END) as retirados
            FROM estudiantes
            WHERE activo = 1
        `;
        const [rows] = await promisePool.query(query);
        return rows[0] || { total: 0, activos: 0, inactivos: 0, egresados: 0, retirados: 0 };
    }

    static async getByGrado() {
        const query = `
            SELECT g.nombre as grado, COUNT(e.id) as total
            FROM grados g
            LEFT JOIN estudiantes e ON g.id = e.grado_id AND e.activo = 1
            WHERE g.activo = 1
            GROUP BY g.id, g.nombre
            ORDER BY g.orden
        `;
        const [rows] = await promisePool.query(query);
        return rows;
    }

    static async getRendimientoGeneral() {
        const query = `
            SELECT 
                AVG(n.nota) as promedio,
                COUNT(CASE WHEN n.nota >= 13 THEN 1 END) as aprobados,
                COUNT(CASE WHEN n.nota < 13 THEN 1 END) as desaprobados
            FROM notas n
            WHERE n.estado = 'REGISTRADA'
        `;
        const [rows] = await promisePool.query(query);
        return rows[0] || { promedio: 0, aprobados: 0, desaprobados: 0 };
    }
}

export default EstudianteModel;