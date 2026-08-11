/**
 * ============================================
 * BROWSER-SIDE API — Réplica de los controladores del backend
 * ============================================
 * Ejecuta 100% en el navegador usando browserDb.js (SQLite WASM).
 * Reproduce exactamente las mismas consultas SQL y las mismas
 * formas de respuesta JSON que el backend Express, para que el
 * frontend funcione sin servidor.
 */

import { promisePool, ensureReady, getDb } from './browserDb.js';
import bcrypt from 'bcryptjs';

/* ================================================================== */
/* JWT compatible (formato header.payload.signature, base64url)       */
/* ================================================================== */

const JWT_SECRET = 'erp-colegio-demo-secret-key-2024';

function base64urlEncode(obj) {
    const json = typeof obj === 'string' ? obj : JSON.stringify(obj);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64urlDecode(str) {
    let s = str.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return decodeURIComponent(escape(atob(s)));
}

function generateToken(payload) {
    const header = { alg: 'HS256', typ: 'JWT' };
    const iat = Math.floor(Date.now() / 1000);
    const body = { ...payload, iat, exp: iat + 7 * 24 * 3600 };
    const h = base64urlEncode(header);
    const p = base64urlEncode(body);
    const sig = base64urlEncode('sig-' + JWT_SECRET); // demo-grade signature
    return `${h}.${p}.${sig}`;
}

function verifyToken(token) {
    try {
        if (!token || typeof token !== 'string') return null;
        const parts = token.split('.');
        if (parts.length !== 3) return null;
        const body = JSON.parse(base64urlDecode(parts[1]));
        if (body.exp && body.exp < Math.floor(Date.now() / 1000)) return null;
        return body;
    } catch {
        return null;
    }
}

/* ================================================================== */
/* Helper: construir una respuesta estilo Express res.json()          */
/* ================================================================== */

function ok(data, extra = {}) {
    return { status: 200, data: { success: true, data, ...extra } };
}
function created(data, message, extra = {}) {
    return { status: 201, data: { success: true, data, message, ...extra } };
}
function err(status, message, extra = {}) {
    return { status, data: { success: false, message, ...extra } };
}
function notFound(message) {
    return err(404, message);
}
function badRequest(message, extra = {}) {
    return err(400, message, extra);
}
function unauthorized(message = 'Credenciales inválidas') {
    return err(401, message);
}
function forbidden(message = 'No tienes permisos para realizar esta acción') {
    return err(403, message);
}

/* ================================================================== */
/* Auth middleware helpers                                              */
/* ================================================================== */

function getAuthUser(headers) {
    const auth = headers?.Authorization || headers?.authorization || '';
    const token = auth.replace(/^Bearer\s+/i, '');
    if (!token) return null;
    return verifyToken(token);
}

function requireAuth(headers) {
    const user = getAuthUser(headers);
    if (!user) return { error: unauthorized('Token no proporcionado o inválido') };
    return { user };
}

function requireRoles(headers, ...roles) {
    const auth = requireAuth(headers);
    if (auth.error) return auth;
    if (roles.length && !roles.includes(auth.user.rol)) {
        return { error: forbidden() };
    }
    return auth;
}

/* ================================================================== */
/* MODELOS (réplicas exactas del backend, usando browserDb promisePool)*/
/* ================================================================== */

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
            `SELECT id, username, email, nombres, apellidos, rol, foto_url, ultimo_login, activo, created_at FROM usuarios ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
            [...params, Number(limit), Number(offset)]
        );
        const [countRows] = await promisePool.query(`SELECT COUNT(*) as total FROM usuarios ${where}`, params);
        return {
            data: rows,
            pagination: { page: Number(page), limit: Number(limit), total: countRows[0].total, pages: Math.ceil(countRows[0].total / limit) },
        };
    }
    static async findByIdAny(id) {
        const [rows] = await promisePool.query('SELECT id, username, email, nombres, apellidos, rol, foto_url, ultimo_login, activo, created_at FROM usuarios WHERE id = ?', [id]);
        return rows[0] || null;
    }
    static async findByUsernameOrEmail(identifier) {
        const [rows] = await promisePool.query('SELECT * FROM usuarios WHERE (username = ? OR email = ?) AND activo = 1', [identifier, identifier]);
        return rows[0] || null;
    }
    static async findByUsername(username) {
        const [rows] = await promisePool.query('SELECT * FROM usuarios WHERE username = ? AND activo = 1', [username]);
        return rows[0] || null;
    }
    static async findByEmail(email) {
        const [rows] = await promisePool.query('SELECT * FROM usuarios WHERE email = ? AND activo = 1', [email]);
        return rows[0] || null;
    }
    static async findById(id) {
        const [rows] = await promisePool.query('SELECT id, username, email, nombres, apellidos, rol, foto_url, ultimo_login FROM usuarios WHERE id = ? AND activo = 1', [id]);
        return rows[0] || null;
    }
    static async create(data) {
        const { username, email, password, nombres, apellidos, rol } = data;
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await promisePool.query(
            'INSERT INTO usuarios (username, email, password, nombres, apellidos, rol) VALUES (?, ?, ?, ?, ?, ?)',
            [username, email, hashedPassword, nombres, apellidos, rol || 'ADMIN']
        );
        return result.insertId;
    }
    static async update(id, data) {
        const fields = [];
        const params = [];
        ['email', 'nombres', 'apellidos', 'rol', 'foto_url'].forEach((key) => {
            if (data[key] !== undefined) { fields.push(`${key} = ?`); params.push(data[key]); }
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
        await promisePool.query("UPDATE usuarios SET ultimo_login = NOW() WHERE id = ?", [id]);
    }
    static async validatePassword(plainPassword, hashedPassword) {
        return bcrypt.compare(plainPassword, hashedPassword);
    }
}

class EstudianteModel {
    static async findAll(filters = {}) {
        let query = `SELECT e.*, g.nombre as grado_nombre, s.nombre as seccion_nombre, s.letra as seccion_letra, sc.nombre as sucursal_nombre, sc.zona as sucursal_zona FROM estudiantes e LEFT JOIN grados g ON e.grado_id = g.id LEFT JOIN secciones s ON e.seccion_id = s.id LEFT JOIN sucursales sc ON e.sucursal_id = sc.id WHERE e.activo = 1`;
        const params = [];
        if (filters.search) {
            query += ' AND (e.nombres LIKE ? OR e.apellidos LIKE ? OR e.codigo LIKE ? OR e.numero_documento LIKE ? OR e.email LIKE ?)';
            params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
        }
        if (filters.grado_id) { query += ' AND e.grado_id = ?'; params.push(filters.grado_id); }
        if (filters.estado) { query += ' AND e.estado = ?'; params.push(filters.estado); }
        if (filters.sucursal_id) { query += ' AND e.sucursal_id = ?'; params.push(filters.sucursal_id); }
        query += ' ORDER BY e.apellidos, e.nombres';
        if (filters.limit) { query += ' LIMIT ? OFFSET ?'; params.push(filters.limit, filters.offset || 0); }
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
        if (filters.grado_id) { query += ' AND e.grado_id = ?'; params.push(filters.grado_id); }
        if (filters.estado) { query += ' AND e.estado = ?'; params.push(filters.estado); }
        const [rows] = await promisePool.query(query, params);
        return rows[0].total;
    }
    static async findById(id) {
        const query = `SELECT e.*, g.nombre as grado_nombre, s.nombre as seccion_nombre, s.letra as seccion_letra, sc.nombre as sucursal_nombre, sc.zona as sucursal_zona FROM estudiantes e LEFT JOIN grados g ON e.grado_id = g.id LEFT JOIN secciones s ON e.seccion_id = s.id LEFT JOIN sucursales sc ON e.sucursal_id = sc.id WHERE e.id = ? AND e.activo = 1`;
        const [rows] = await promisePool.query(query, [id]);
        return rows[0] || null;
    }
    static async getNextCodigo(year = new Date().getFullYear()) {
        const prefix = `EST-${year}-`;
        const [rows] = await promisePool.query(
            `SELECT codigo FROM estudiantes WHERE codigo LIKE ? ORDER BY CAST(SUBSTRING(codigo, LENGTH(?) + 1) AS UNSIGNED) DESC LIMIT 1`,
            [`${prefix}%`, prefix]
        );
        let siguienteNumero = 1;
        if (rows.length > 0) {
            const match = rows[0].codigo.match(/(\d+)$/);
            if (match) siguienteNumero = parseInt(match[1], 10) + 1;
        }
        return `${prefix}${String(siguienteNumero).padStart(4, '0')}`;
    }
    static async findByDocumento(documento) {
        const [rows] = await promisePool.query('SELECT * FROM estudiantes WHERE numero_documento = ? AND activo = 1', [documento]);
        return rows[0] || null;
    }
    static async findByEncargadoDocumento(documento) {
        const [rows] = await promisePool.query(`SELECT e.*, g.nombre as grado_nombre, s.nombre as seccion_nombre, s.letra as seccion_letra, sc.nombre as sucursal_nombre, sc.zona as sucursal_zona FROM estudiantes e LEFT JOIN grados g ON e.grado_id = g.id LEFT JOIN secciones s ON e.seccion_id = s.id LEFT JOIN sucursales sc ON e.sucursal_id = sc.id WHERE e.encargado_documento_numero = ? AND e.activo = 1 ORDER BY e.apellidos, e.nombres`, [documento]);
        return rows;
    }
    static async searchTutores(search) {
        const term = `%${search}%`;
        const [rows] = await promisePool.query(`SELECT DISTINCT e.encargado_nombre, e.encargado_apellidos, e.encargado_parentesco, e.encargado_telefono, e.encargado_email, e.encargado_direccion, e.encargado_ocupacion, e.encargado_documento_tipo, e.encargado_documento_numero FROM estudiantes e WHERE e.activo = 1 AND (e.encargado_nombre LIKE ? OR e.encargado_apellidos LIKE ? OR e.encargado_documento_numero LIKE ? OR e.encargado_telefono LIKE ? OR e.encargado_email LIKE ?) ORDER BY e.encargado_apellidos, e.encargado_nombre LIMIT 50`, [term, term, term, term, term]);
        return rows;
    }
    static async create(data) {
        const { codigo, nombres, apellidos, fecha_nacimiento, genero, tipo_documento, numero_documento, direccion, telefono, email, fecha_ingreso, grado_id, seccion_id,
            lugar_nacimiento, nacionalidad, idioma_domicilio,
            padre_nombre, padre_apellidos, padre_telefono, padre_email, padre_ocupacion,
            madre_nombre, madre_apellidos, madre_telefono, madre_email, madre_ocupacion,
            encargado_nombre, encargado_apellidos, encargado_parentesco, encargado_telefono, encargado_email, encargado_direccion, encargado_ocupacion, encargado_documento_tipo, encargado_documento_numero,
            encargado_foto_frontal, encargado_foto_posterior, sucursal_id,
            observaciones_generales } = data;
        const [result] = await promisePool.query(
            `INSERT INTO estudiantes (codigo, nombres, apellidos, fecha_nacimiento, genero, tipo_documento, numero_documento, direccion, telefono, email, fecha_ingreso, grado_id, seccion_id, lugar_nacimiento, nacionalidad, idioma_domicilio, padre_nombre, padre_apellidos, padre_telefono, padre_email, padre_ocupacion, madre_nombre, madre_apellidos, madre_telefono, madre_email, madre_ocupacion, encargado_nombre, encargado_apellidos, encargado_parentesco, encargado_telefono, encargado_email, encargado_direccion, encargado_ocupacion, encargado_documento_tipo, encargado_documento_numero, encargado_foto_frontal, encargado_foto_posterior, sucursal_id, observaciones_generales) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [codigo, nombres, apellidos, fecha_nacimiento, genero, tipo_documento || 'DNI', numero_documento, direccion, telefono, email, fecha_ingreso || new Date().toISOString().split('T')[0], grado_id, seccion_id,
            lugar_nacimiento || null, nacionalidad || 'Peruana', idioma_domicilio || null,
            padre_nombre || null, padre_apellidos || null, padre_telefono || null, padre_email || null, padre_ocupacion || null,
            madre_nombre || null, madre_apellidos || null, madre_telefono || null, madre_email || null, madre_ocupacion || null,
            encargado_nombre || null, encargado_apellidos || null, encargado_parentesco || null, encargado_telefono || null, encargado_email || null, encargado_direccion || null, encargado_ocupacion || null, encargado_documento_tipo || null, encargado_documento_numero || null,
            encargado_foto_frontal || null, encargado_foto_posterior || null, sucursal_id || null,
            observaciones_generales || null]
        );
        return result.insertId;
    }
    static async update(id, data) {
        const fields = [];
        const values = [];
        const allowedFields = ['nombres', 'apellidos', 'fecha_nacimiento', 'genero', 'tipo_documento', 'numero_documento', 'direccion', 'telefono', 'email', 'estado', 'grado_id', 'seccion_id', 'foto_url',
            'lugar_nacimiento', 'nacionalidad', 'idioma_domicilio',
            'padre_nombre', 'padre_apellidos', 'padre_telefono', 'padre_email', 'padre_ocupacion',
            'madre_nombre', 'madre_apellidos', 'madre_telefono', 'madre_email', 'madre_ocupacion',
            'encargado_nombre', 'encargado_apellidos', 'encargado_parentesco', 'encargado_telefono', 'encargado_email', 'encargado_direccion', 'encargado_ocupacion', 'encargado_documento_tipo', 'encargado_documento_numero',
            'encargado_foto_frontal', 'encargado_foto_posterior', 'sucursal_id',
            'observaciones_generales'];
        allowedFields.forEach((field) => {
            if (data[field] !== undefined) { fields.push(`${field} = ?`); values.push(data[field]); }
        });
        if (fields.length === 0) return false;
        values.push(id);
        const [result] = await promisePool.query(`UPDATE estudiantes SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND activo = 1`, values);
        return result.affectedRows > 0;
    }
    static async delete(id) {
        const [result] = await promisePool.query('UPDATE estudiantes SET activo = 0 WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
    static async updateFoto(id, fotoUrl) {
        const [result] = await promisePool.query('UPDATE estudiantes SET foto_url = ?, updated_at = NOW() WHERE id = ?', [fotoUrl, id]);
        return result.affectedRows > 0;
    }
    static async getStats() {
        const [rows] = await promisePool.query(`SELECT COUNT(*) as total, SUM(CASE WHEN estado = 'ACTIVO' THEN 1 ELSE 0 END) as activos, SUM(CASE WHEN estado = 'INACTIVO' THEN 1 ELSE 0 END) as inactivos, SUM(CASE WHEN estado = 'EGRESADO' THEN 1 ELSE 0 END) as egresados, SUM(CASE WHEN estado = 'RETIRADO' THEN 1 ELSE 0 END) as retirados FROM estudiantes WHERE activo = 1`);
        return rows[0] || { total: 0, activos: 0, inactivos: 0, egresados: 0, retirados: 0 };
    }
    static async getByGrado() {
        const [rows] = await promisePool.query(`SELECT g.nombre as grado, COUNT(e.id) as total FROM grados g LEFT JOIN estudiantes e ON g.id = e.grado_id AND e.activo = 1 WHERE g.activo = 1 GROUP BY g.id, g.nombre ORDER BY g.orden`);
        return rows;
    }
    static async getRendimientoGeneral() {
        const [rows] = await promisePool.query(`SELECT AVG(n.nota) as promedio, COUNT(CASE WHEN n.nota >= 13 THEN 1 END) as aprobados, COUNT(CASE WHEN n.nota < 13 THEN 1 END) as desaprobados FROM notas n WHERE n.estado = 'REGISTRADA'`);
        return rows[0] || { promedio: 0, aprobados: 0, desaprobados: 0 };
    }
}

class DocenteModel {
    static async findAll(filters = {}) {
        let query = `SELECT d.*, COUNT(c.id) as cursos_asignados, sc.nombre as sucursal_nombre, sc.zona as sucursal_zona FROM docentes d LEFT JOIN cursos c ON d.id = c.docente_id AND c.activo = 1 LEFT JOIN sucursales sc ON d.sucursal_id = sc.id WHERE d.activo = 1`;
        const params = [];
        if (filters.search) {
            query += ' AND (d.nombres LIKE ? OR d.apellidos LIKE ? OR d.codigo LIKE ? OR d.numero_documento LIKE ?)';
            params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`);
        }
        if (filters.especialidad) { query += ' AND d.especialidad = ?'; params.push(filters.especialidad); }
        if (filters.estado) { query += ' AND d.estado = ?'; params.push(filters.estado); }
        if (filters.sucursal_id) { query += ' AND d.sucursal_id = ?'; params.push(filters.sucursal_id); }
        query += ' GROUP BY d.id ORDER BY d.apellidos, d.nombres';
        const [rows] = await promisePool.query(query, params);
        return rows;
    }
    static async findById(id) {
        const [rows] = await promisePool.query(`SELECT d.*, COUNT(c.id) as cursos_asignados, sc.nombre as sucursal_nombre, sc.zona as sucursal_zona FROM docentes d LEFT JOIN cursos c ON d.id = c.docente_id AND c.activo = 1 LEFT JOIN sucursales sc ON d.sucursal_id = sc.id WHERE d.id = ? AND d.activo = 1 GROUP BY d.id`, [id]);
        return rows[0] || null;
    }
    static async getNextCodigo(year = new Date().getFullYear()) {
        const prefix = `DOC-${year}-`;
        const [rows] = await promisePool.query(`SELECT codigo FROM docentes WHERE codigo LIKE ? ORDER BY CAST(SUBSTRING(codigo, LENGTH(?) + 1) AS UNSIGNED) DESC LIMIT 1`, [`${prefix}%`, prefix]);
        let siguienteNumero = 1;
        if (rows.length > 0) {
            const match = rows[0].codigo.match(/(\d+)$/);
            if (match) siguienteNumero = parseInt(match[1], 10) + 1;
        }
        return `${prefix}${String(siguienteNumero).padStart(4, '0')}`;
    }
    static async create(data) {
        const { codigo, nombres, apellidos, fecha_nacimiento, tipo_documento, numero_documento, direccion, telefono, email, especialidad, fecha_ingreso, sucursal_id } = data;
        const [result] = await promisePool.query(
            `INSERT INTO docentes (codigo, nombres, apellidos, fecha_nacimiento, tipo_documento, numero_documento, direccion, telefono, email, especialidad, fecha_ingreso, sucursal_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [codigo, nombres, apellidos, fecha_nacimiento, tipo_documento || 'DNI', numero_documento, direccion, telefono, email, especialidad, fecha_ingreso || new Date().toISOString().split('T')[0], sucursal_id || null]
        );
        return result.insertId;
    }
    static async update(id, data) {
        const fields = [];
        const values = [];
        const allowedFields = ['nombres', 'apellidos', 'fecha_nacimiento', 'tipo_documento', 'numero_documento', 'direccion', 'telefono', 'email', 'especialidad', 'estado', 'foto_url', 'sucursal_id'];
        allowedFields.forEach((field) => {
            if (data[field] !== undefined) { fields.push(`${field} = ?`); values.push(data[field]); }
        });
        if (fields.length === 0) return false;
        values.push(id);
        const [result] = await promisePool.query(`UPDATE docentes SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND activo = 1`, values);
        return result.affectedRows > 0;
    }
    static async delete(id) {
        const [result] = await promisePool.query('UPDATE docentes SET activo = 0 WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
    static async updateFoto(id, fotoUrl) {
        const [result] = await promisePool.query('UPDATE docentes SET foto_url = ?, updated_at = NOW() WHERE id = ?', [fotoUrl, id]);
        return result.affectedRows > 0;
    }
    static async getStats() {
        const [rows] = await promisePool.query(`SELECT COUNT(*) as total, SUM(CASE WHEN estado = 'ACTIVO' THEN 1 ELSE 0 END) as activos, SUM(CASE WHEN estado = 'INACTIVO' THEN 1 ELSE 0 END) as inactivos FROM docentes WHERE activo = 1`);
        return rows[0] || { total: 0, activos: 0, inactivos: 0 };
    }
    static async getCursos(id) {
        const [rows] = await promisePool.query(`SELECT c.*, g.nombre as grado_nombre FROM cursos c LEFT JOIN grados g ON c.grado_id = g.id WHERE c.docente_id = ? AND c.activo = 1`, [id]);
        return rows;
    }
    static async getLinkedUser(id) {
        const [docRows] = await promisePool.query('SELECT email, numero_documento FROM docentes WHERE id = ? AND activo = 1', [id]);
        if (!docRows[0]) return null;
        const doc = docRows[0];
        const [userRows] = await promisePool.query('SELECT id, username, email, nombres, apellidos, rol, foto_url, activo, ultimo_login FROM usuarios WHERE email = ? OR username = ? LIMIT 1', [doc.email, doc.numero_documento]);
        return userRows[0] || null;
    }
    static async getAsistenciasRegistradas(docenteId, limit = 100) {
        const [rows] = await promisePool.query(`SELECT a.*, e.nombres as estudiante_nombres, e.apellidos as estudiante_apellidos, e.codigo as estudiante_codigo, c.nombre as curso_nombre FROM asistencias a LEFT JOIN estudiantes e ON a.estudiante_id = e.id LEFT JOIN cursos c ON a.curso_id = c.id WHERE a.registrado_por IN (SELECT u.id FROM usuarios u INNER JOIN docentes d ON (u.email = d.email OR u.username = d.numero_documento) WHERE d.id = ? AND d.activo = 1) ORDER BY a.fecha DESC, a.id DESC LIMIT ?`, [docenteId, limit]);
        return rows;
    }
}

class CursoModel {
    static async findAll(filters = {}) {
        let query = `SELECT c.*, g.nombre as grado_nombre, d.nombres as docente_nombres, d.apellidos as docente_apellidos FROM cursos c LEFT JOIN grados g ON c.grado_id = g.id LEFT JOIN docentes d ON c.docente_id = d.id WHERE c.activo = 1`;
        const params = [];
        if (filters.search) { query += ' AND (c.nombre LIKE ? OR c.codigo LIKE ?)'; params.push(`%${filters.search}%`, `%${filters.search}%`); }
        if (filters.grado_id) { query += ' AND c.grado_id = ?'; params.push(filters.grado_id); }
        if (filters.docente_id) { query += ' AND c.docente_id = ?'; params.push(filters.docente_id); }
        query += ' ORDER BY c.nombre';
        const [rows] = await promisePool.query(query, params);
        return rows;
    }
    static async findById(id) {
        const [rows] = await promisePool.query(`SELECT c.*, g.nombre as grado_nombre, d.nombres as docente_nombres, d.apellidos as docente_apellidos FROM cursos c LEFT JOIN grados g ON c.grado_id = g.id LEFT JOIN docentes d ON c.docente_id = d.id WHERE c.id = ? AND c.activo = 1`, [id]);
        return rows[0] || null;
    }
    static async findByCodigo(codigo) {
        const [rows] = await promisePool.query('SELECT * FROM cursos WHERE codigo = ? AND activo = 1', [codigo]);
        return rows[0] || null;
    }
    static async create(data) {
        const { codigo, nombre, descripcion, horas_semanales, grado_id, docente_id } = data;
        const [result] = await promisePool.query('INSERT INTO cursos (codigo, nombre, descripcion, horas_semanales, grado_id, docente_id) VALUES (?, ?, ?, ?, ?, ?)', [codigo, nombre, descripcion, horas_semanales || 4, grado_id, docente_id]);
        return result.insertId;
    }
    static async update(id, data) {
        const fields = [];
        const values = [];
        ['nombre', 'descripcion', 'horas_semanales', 'grado_id', 'docente_id'].forEach((field) => {
            if (data[field] !== undefined) { fields.push(`${field} = ?`); values.push(data[field]); }
        });
        if (fields.length === 0) return false;
        values.push(id);
        const [result] = await promisePool.query(`UPDATE cursos SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND activo = 1`, values);
        return result.affectedRows > 0;
    }
    static async delete(id) {
        const [result] = await promisePool.query('UPDATE cursos SET activo = 0 WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
    static async getStats() {
        const [rows] = await promisePool.query(`SELECT COUNT(*) as total, SUM(horas_semanales) as total_horas FROM cursos WHERE activo = 1`);
        return rows[0] || { total: 0, total_horas: 0 };
    }
    static async getEstudiantes(id) {
        const [rows] = await promisePool.query(`SELECT e.*, g.nombre as grado_nombre, s.nombre as seccion_nombre, s.letra as seccion_letra FROM estudiantes e LEFT JOIN grados g ON e.grado_id = g.id LEFT JOIN secciones s ON e.seccion_id = s.id WHERE e.grado_id = (SELECT grado_id FROM cursos WHERE id = ?) AND e.activo = 1`, [id]);
        return rows;
    }
}

class EvaluacionModel {
    static async findAll(filters = {}) {
        let query = `SELECT e.*, c.nombre as curso_nombre, d.nombres as docente_nombres, d.apellidos as docente_apellidos FROM evaluaciones e LEFT JOIN cursos c ON e.curso_id = c.id LEFT JOIN docentes d ON c.docente_id = d.id WHERE e.activo = 1`;
        const params = [];
        if (filters.curso_id) { query += ' AND e.curso_id = ?'; params.push(filters.curso_id); }
        if (filters.estado) { query += ' AND e.estado = ?'; params.push(filters.estado); }
        if (filters.tipo) { query += ' AND e.tipo = ?'; params.push(filters.tipo); }
        query += ' ORDER BY e.fecha_publicacion DESC';
        const [rows] = await promisePool.query(query, params);
        return rows;
    }
    static async findById(id) {
        const [rows] = await promisePool.query(`SELECT e.*, c.nombre as curso_nombre, d.nombres as docente_nombres, d.apellidos as docente_apellidos FROM evaluaciones e LEFT JOIN cursos c ON e.curso_id = c.id LEFT JOIN docentes d ON c.docente_id = d.id WHERE e.id = ? AND e.activo = 1`, [id]);
        return rows[0] || null;
    }
    static async findByCodigo(codigo) {
        const [rows] = await promisePool.query('SELECT * FROM evaluaciones WHERE codigo = ? AND activo = 1', [codigo]);
        return rows[0] || null;
    }
    static async create(data) {
        const { codigo, nombre, descripcion, curso_id, tipo, ponderacion, puntaje_maximo, fecha_publicacion, fecha_cierre } = data;
        const [result] = await promisePool.query(
            `INSERT INTO evaluaciones (codigo, nombre, descripcion, curso_id, tipo, ponderacion, puntaje_maximo, fecha_publicacion, fecha_cierre) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [codigo, nombre, descripcion, curso_id, tipo || 'PRACTICA', ponderacion || 1.0, puntaje_maximo || 20.0, fecha_publicacion, fecha_cierre]
        );
        return result.insertId;
    }
    static async update(id, data) {
        const fields = [];
        const values = [];
        ['nombre', 'descripcion', 'tipo', 'ponderacion', 'puntaje_maximo', 'fecha_publicacion', 'fecha_cierre', 'estado'].forEach((field) => {
            if (data[field] !== undefined) { fields.push(`${field} = ?`); values.push(data[field]); }
        });
        if (fields.length === 0) return false;
        values.push(id);
        const [result] = await promisePool.query(`UPDATE evaluaciones SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ? AND activo = 1`, values);
        return result.affectedRows > 0;
    }
    static async delete(id) {
        const [result] = await promisePool.query('UPDATE evaluaciones SET activo = 0 WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
    static async publicar(id) {
        const [result] = await promisePool.query("UPDATE evaluaciones SET estado = 'PUBLICADA', fecha_publicacion = NOW() WHERE id = ?", [id]);
        return result.affectedRows > 0;
    }
    static async getNotas(id) {
        const [rows] = await promisePool.query(`SELECT n.*, e.nombres as estudiante_nombres, e.apellidos as estudiante_apellidos, e.codigo as estudiante_codigo FROM notas n LEFT JOIN estudiantes e ON n.estudiante_id = e.id WHERE n.evaluacion_id = ? AND n.estado = 'REGISTRADA' ORDER BY e.apellidos, e.nombres`, [id]);
        return rows;
    }
}

class NotaModel {
    static async findByEstudianteId(estudianteId) {
        const [rows] = await promisePool.query(`SELECT n.*, c.nombre as curso_nombre, ev.nombre as evaluacion_nombre, ev.tipo as evaluacion_tipo, ev.fecha_publicacion as evaluacion_fecha FROM notas n LEFT JOIN evaluaciones ev ON n.evaluacion_id = ev.id LEFT JOIN cursos c ON ev.curso_id = c.id WHERE n.estudiante_id = ? ORDER BY ev.fecha_publicacion DESC, n.created_at DESC`, [estudianteId]);
        return rows;
    }
    static async findById(id) {
        const [rows] = await promisePool.query(`SELECT n.*, c.nombre as curso_nombre, ev.nombre as evaluacion_nombre FROM notas n LEFT JOIN evaluaciones ev ON n.evaluacion_id = ev.id LEFT JOIN cursos c ON ev.curso_id = c.id WHERE n.id = ?`, [id]);
        return rows[0] || null;
    }
    static async findByEstudianteYEvaluacion(estudianteId, evaluacionId) {
        const [rows] = await promisePool.query('SELECT * FROM notas WHERE estudiante_id = ? AND evaluacion_id = ?', [estudianteId, evaluacionId]);
        return rows[0] || null;
    }
    static async create(data) {
        const { estudiante_id, evaluacion_id, nota, nota_letra, estado, publicado, comentario } = data;
        const [result] = await promisePool.query('INSERT INTO notas (estudiante_id, evaluacion_id, nota, nota_letra, estado, publicado, comentario) VALUES (?, ?, ?, ?, ?, ?, ?)', [estudiante_id, evaluacion_id, nota, nota_letra || null, estado || 'REGISTRADA', publicado || 0, comentario || null]);
        return result.insertId;
    }
    static async update(id, data) {
        const fields = [];
        const params = [];
        ['nota', 'nota_letra', 'estado', 'publicado', 'comentario'].forEach((key) => {
            if (data[key] !== undefined) { fields.push(`${key} = ?`); params.push(data[key]); }
        });
        if (fields.length === 0) return this.findById(id);
        params.push(id);
        await promisePool.query(`UPDATE notas SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, params);
        return this.findById(id);
    }
    static async upsert(evaluacionId, estudianteId, { nota, comentario }) {
        const existing = await this.findByEstudianteYEvaluacion(estudianteId, evaluacionId);
        if (existing) return this.update(existing.id, { nota, comentario, estado: 'REGISTRADA' });
        const id = await this.create({ estudiante_id: estudianteId, evaluacion_id: evaluacionId, nota, comentario, estado: 'REGISTRADA' });
        return this.findById(id);
    }
}

class AsistenciaModel {
    static async findAll(filters = {}) {
        const { estudiante_id, curso_id, fecha_desde, fecha_hasta } = filters;
        let query = `SELECT a.*, c.nombre as curso_nombre, CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre FROM asistencias a LEFT JOIN cursos c ON a.curso_id = c.id LEFT JOIN estudiantes est ON a.estudiante_id = est.id WHERE 1=1`;
        const params = [];
        if (estudiante_id) { query += ' AND a.estudiante_id = ?'; params.push(estudiante_id); }
        if (curso_id) { query += ' AND a.curso_id = ?'; params.push(curso_id); }
        if (fecha_desde) { query += ' AND a.fecha >= ?'; params.push(fecha_desde); }
        if (fecha_hasta) { query += ' AND a.fecha <= ?'; params.push(fecha_hasta); }
        query += ' ORDER BY a.fecha DESC';
        const [rows] = await promisePool.query(query, params);
        return rows;
    }
    static async findByEstudianteId(estudianteId) {
        const [rows] = await promisePool.query(`SELECT a.*, c.nombre as curso_nombre, c.id as curso_id FROM asistencias a LEFT JOIN cursos c ON a.curso_id = c.id WHERE a.estudiante_id = ? ORDER BY a.fecha DESC`, [estudianteId]);
        return rows;
    }
    static async findById(id) {
        const [rows] = await promisePool.query(`SELECT a.*, c.nombre as curso_nombre FROM asistencias a LEFT JOIN cursos c ON a.curso_id = c.id WHERE a.id = ?`, [id]);
        return rows[0] || null;
    }
    static async findByEstudianteCursoFecha(estudianteId, cursoId, fecha) {
        const [rows] = await promisePool.query('SELECT * FROM asistencias WHERE estudiante_id = ? AND curso_id = ? AND fecha = ?', [estudianteId, cursoId, fecha]);
        return rows[0] || null;
    }
    static async create(data) {
        const { estudiante_id, curso_id, fecha, tipo, observaciones, justificacion, registrado_por, fecha_hora, bloqueado } = data;
        const [result] = await promisePool.query('INSERT INTO asistencias (estudiante_id, curso_id, fecha, tipo, observaciones, justificacion, registrado_por, fecha_hora, bloqueado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [estudiante_id, curso_id, fecha || new Date().toISOString().split('T')[0], tipo || 'P', observaciones || null, justificacion || null, registrado_por || null, fecha_hora || new Date().toISOString(), bloqueado ? 1 : 0]);
        return result.insertId;
    }
    static async update(id, data) {
        const fields = [];
        const params = [];
        ['fecha', 'tipo', 'observaciones', 'justificacion', 'registrado_por', 'fecha_hora', 'bloqueado'].forEach((key) => {
            if (data[key] !== undefined) { fields.push(`${key} = ?`); params.push(data[key]); }
        });
        if (fields.length === 0) return this.findById(id);
        params.push(id);
        await promisePool.query(`UPDATE asistencias SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, params);
        return this.findById(id);
    }
    static async delete(id) {
        const [result] = await promisePool.query('DELETE FROM asistencias WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
    static async getStats() {
        const [rows] = await promisePool.query(`SELECT COUNT(*) as total, SUM(CASE WHEN tipo = 'P' THEN 1 ELSE 0 END) as presentes, SUM(CASE WHEN tipo = 'FI' THEN 1 ELSE 0 END) as ausentes, SUM(CASE WHEN tipo = 'T' THEN 1 ELSE 0 END) as tardanzas, SUM(CASE WHEN tipo = 'FJ' THEN 1 ELSE 0 END) as justificados FROM asistencias`);
        return rows[0] || { total: 0, presentes: 0, ausentes: 0, tardanzas: 0, justificados: 0 };
    }
    static async getRecientes(limit = 10) {
        const [rows] = await promisePool.query(`SELECT a.*, c.nombre as curso_nombre, CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre FROM asistencias a LEFT JOIN cursos c ON a.curso_id = c.id LEFT JOIN estudiantes est ON a.estudiante_id = est.id ORDER BY a.fecha DESC LIMIT ?`, [Number(limit)]);
        return rows;
    }
}

class CuotaModel {
    static async findByPension(pensionId) {
        const [rows] = await promisePool.query(`SELECT c.*, DATE_FORMAT(c.fecha_vencimiento, '%Y-%m-%d') as fecha_vencimiento_formateada, DATE_FORMAT(c.fecha_pago, '%Y-%m-%d') as fecha_pago_formateada, DATEDIFF(c.fecha_vencimiento, CURDATE()) as dias_para_vencer, CASE WHEN c.estado = 'PAGADA' THEN 1 ELSE 0 END as pagada FROM cuotas c WHERE c.pension_id = ? ORDER BY c.numero_cuota ASC`, [pensionId]);
        return rows;
    }
    static async create(data) {
        const { pension_id, numero_cuota, fecha_vencimiento, monto, estado, saldo_pendiente, fecha_pago, monto_pagado, comprobante_pago, metodo_pago, observaciones } = data;
        const [result] = await promisePool.query(`INSERT INTO cuotas (pension_id, numero_cuota, fecha_vencimiento, monto, saldo_pendiente, estado, fecha_pago, monto_pagado, comprobante_pago, metodo_pago, observaciones) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [pension_id, numero_cuota, fecha_vencimiento, monto, saldo_pendiente || monto, estado || 'PENDIENTE', fecha_pago || null, monto_pagado || 0, comprobante_pago || null, metodo_pago || null, observaciones || null]);
        return result.insertId;
    }
    static async deleteByPension(pensionId) {
        const [result] = await promisePool.query('DELETE FROM cuotas WHERE pension_id = ?', [pensionId]);
        return result.affectedRows > 0;
    }
}

class PensionModel {
    static async findAll(filters = {}) {
        const { estudiante_id, estado, mes_desde, mes_hasta, year } = filters;
        let query = `SELECT p.*, CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre, est.codigo as estudiante_codigo, DATE_FORMAT(p.mes, '%Y-%m') as mes_formateado, DATE_FORMAT(p.fecha_vencimiento, '%Y-%m-%d') as fecha_vencimiento_formateada, (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id) as total_cuotas, (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id AND c.estado = 'PAGADA') as cuotas_pagadas, (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id AND c.estado = 'PENDIENTE') as cuotas_pendientes, (SELECT SUM(c.monto_pagado) FROM cuotas c WHERE c.pension_id = p.id) as total_pagado, (SELECT SUM(c.saldo_pendiente) FROM cuotas c WHERE c.pension_id = p.id) as total_pendiente, CASE WHEN (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id) = (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id AND c.estado = 'PAGADA') THEN 'PAGADA' WHEN p.mes < CURDATE() AND p.estado != 'PAGADA' THEN 'VENCIDA' ELSE p.estado END as estado_actual FROM pensiones p LEFT JOIN estudiantes est ON p.estudiante_id = est.id WHERE 1=1`;
        const params = [];
        if (estudiante_id) { query += ' AND p.estudiante_id = ?'; params.push(estudiante_id); }
        if (estado) { query += ' AND p.estado = ?'; params.push(estado); }
        if (mes_desde) { query += ' AND p.mes >= ?'; params.push(mes_desde); }
        if (mes_hasta) { query += ' AND p.mes <= ?'; params.push(mes_hasta); }
        if (year) { query += ' AND YEAR(p.mes) = ?'; params.push(year); }
        query += ' ORDER BY p.mes DESC, est.apellidos ASC';
        const [rows] = await promisePool.query(query, params);
        return rows;
    }
    static async findByEstudianteId(estudianteId) {
        const [rows] = await promisePool.query(`SELECT p.*, DATE_FORMAT(p.mes, '%Y-%m') as mes_formateado, DATE_FORMAT(p.fecha_vencimiento, '%Y-%m-%d') as fecha_vencimiento_formateada, (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id) as total_cuotas, (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id AND c.estado = 'PAGADA') as cuotas_pagadas, (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id AND c.estado = 'PENDIENTE') as cuotas_pendientes, (SELECT SUM(c.monto_pagado) FROM cuotas c WHERE c.pension_id = p.id) as total_pagado, (SELECT SUM(c.saldo_pendiente) FROM cuotas c WHERE c.pension_id = p.id) as total_pendiente FROM pensiones p WHERE p.estudiante_id = ? ORDER BY p.mes DESC`, [estudianteId]);
        return rows;
    }
    static async findById(id) {
        const [rows] = await promisePool.query(`SELECT p.*, CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre, est.codigo as estudiante_codigo, DATE_FORMAT(p.mes, '%Y-%m') as mes_formateado, DATE_FORMAT(p.fecha_vencimiento, '%Y-%m-%d') as fecha_vencimiento_formateada, DATE_FORMAT(p.created_at, '%Y-%m-%d %H:%i') as creado_formateado, DATE_FORMAT(p.updated_at, '%Y-%m-%d %H:%i') as actualizado_formateado FROM pensiones p LEFT JOIN estudiantes est ON p.estudiante_id = est.id WHERE p.id = ?`, [id]);
        return rows[0] || null;
    }
    static async create(data) {
        const { estudiante_id, mes, monto, fecha_vencimiento, estado, observaciones, numero_cuotas = 10 } = data;
        const [estudiante] = await promisePool.query('SELECT id FROM estudiantes WHERE id = ? AND activo = 1', [estudiante_id]);
        if (estudiante.length === 0) throw new Error('Estudiante no encontrado');
        const [existing] = await promisePool.query('SELECT id FROM pensiones WHERE estudiante_id = ? AND mes = ?', [estudiante_id, mes]);
        if (existing.length > 0) throw new Error('Ya existe una pensión para este estudiante en el mes especificado');
        const [result] = await promisePool.query(`INSERT INTO pensiones (estudiante_id, mes, monto, fecha_vencimiento, estado, observaciones) VALUES (?, ?, ?, ?, ?, ?)`, [estudiante_id, mes, monto, fecha_vencimiento || null, estado || 'PENDIENTE', observaciones || null]);
        const pensionId = result.insertId;
        if (numero_cuotas > 0) await this.generarCuotas(pensionId, numero_cuotas);
        return pensionId;
    }
    static async update(id, data) {
        const fields = [];
        const params = [];
        ['mes', 'monto', 'fecha_vencimiento', 'estado', 'observaciones'].forEach((field) => {
            if (data[field] !== undefined) { fields.push(`${field} = ?`); params.push(data[field]); }
        });
        if (fields.length === 0) return this.findById(id);
        fields.push('updated_at = NOW()');
        params.push(id);
        await promisePool.query(`UPDATE pensiones SET ${fields.join(', ')} WHERE id = ?`, params);
        return this.findById(id);
    }
    static async delete(id) {
        await CuotaModel.deleteByPension(id);
        const [result] = await promisePool.query('DELETE FROM pensiones WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
    static async generarCuotas(pensionId, numeroCuotas = 10) {
        const pension = await this.findById(pensionId);
        if (!pension) throw new Error('Pensión no encontrada');
        if (numeroCuotas < 1 || numeroCuotas > 12) throw new Error('El número de cuotas debe estar entre 1 y 12');
        const montoCuota = parseFloat((pension.monto / numeroCuotas).toFixed(2));
        const sumaCuotas = montoCuota * (numeroCuotas - 1);
        const ultimaCuota = parseFloat((pension.monto - sumaCuotas).toFixed(2));
        const fechaInicio = new Date(pension.mes);
        const yr = fechaInicio.getFullYear();
        const mo = fechaInicio.getMonth();
        await CuotaModel.deleteByPension(pensionId);
        let cuotasCreadas = 0;
        for (let i = 0; i < numeroCuotas; i++) {
            const fechaVencimiento = new Date(yr, mo + i, 10);
            if (fechaVencimiento.getDay() === 0) fechaVencimiento.setDate(fechaVencimiento.getDate() + 1);
            else if (fechaVencimiento.getDay() === 6) fechaVencimiento.setDate(fechaVencimiento.getDate() + 2);
            await CuotaModel.create({
                pension_id: pensionId, numero_cuota: i + 1,
                fecha_vencimiento: fechaVencimiento.toISOString().split('T')[0],
                monto: i === numeroCuotas - 1 ? ultimaCuota : montoCuota,
                estado: 'PENDIENTE',
                saldo_pendiente: i === numeroCuotas - 1 ? ultimaCuota : montoCuota,
                observaciones: `Cuota ${i + 1} de ${numeroCuotas}`,
            });
            cuotasCreadas++;
        }
        return cuotasCreadas;
    }
    static async getEstadisticas() {
        const [rows] = await promisePool.query(`SELECT COUNT(*) as total, SUM(CASE WHEN estado = 'PAGADA' THEN 1 ELSE 0 END) as pagadas, SUM(CASE WHEN estado = 'PENDIENTE' THEN 1 ELSE 0 END) as pendientes, SUM(CASE WHEN estado = 'VENCIDA' THEN 1 ELSE 0 END) as vencidas, SUM(monto) as monto_total, SUM(CASE WHEN estado = 'PAGADA' THEN monto ELSE 0 END) as monto_pagado, SUM(CASE WHEN estado IN ('PENDIENTE', 'VENCIDA') THEN monto ELSE 0 END) as monto_pendiente FROM pensiones WHERE YEAR(mes) = YEAR(CURDATE())`);
        return rows[0] || { total: 0, pagadas: 0, pendientes: 0, vencidas: 0, monto_total: 0, monto_pagado: 0, monto_pendiente: 0 };
    }
}

class PagoModel {
    static async findAll(filters = {}) {
        const { estudiante_id, cuota_id, estado, fecha_desde, fecha_hasta, limit, sortBy, sortOrder } = filters;
        let query = `SELECT p.*, cu.numero_cuota, cu.pension_id, pe.mes as pension_mes, pe.monto as pension_monto, CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre, est.codigo as estudiante_codigo FROM pagos p LEFT JOIN cuotas cu ON p.cuota_id = cu.id LEFT JOIN pensiones pe ON cu.pension_id = pe.id LEFT JOIN estudiantes est ON p.estudiante_id = est.id WHERE 1=1`;
        const params = [];
        if (estudiante_id) { query += ' AND p.estudiante_id = ?'; params.push(estudiante_id); }
        if (cuota_id) { query += ' AND p.cuota_id = ?'; params.push(cuota_id); }
        if (estado) { query += ' AND p.estado = ?'; params.push(estado); }
        if (fecha_desde) { query += ' AND p.fecha_pago >= ?'; params.push(fecha_desde); }
        if (fecha_hasta) { query += ' AND p.fecha_pago <= ?'; params.push(fecha_hasta); }
        const allowedSort = ['fecha_pago', 'monto', 'created_at', 'estado'];
        const orderBy = allowedSort.includes(sortBy) ? sortBy : 'fecha_pago';
        const order = sortOrder === 'ASC' ? 'ASC' : 'DESC';
        query += ` ORDER BY p.${orderBy} ${order}`;
        if (limit) { query += ' LIMIT ?'; params.push(Number(limit)); }
        const [rows] = await promisePool.query(query, params);
        return rows;
    }
    static async findByEstudianteId(estudianteId) {
        const [rows] = await promisePool.query(`SELECT p.*, cu.numero_cuota, cu.pension_id, pe.mes as pension_mes, pe.estado as pension_estado FROM pagos p LEFT JOIN cuotas cu ON p.cuota_id = cu.id LEFT JOIN pensiones pe ON cu.pension_id = pe.id WHERE p.estudiante_id = ? ORDER BY p.fecha_pago DESC`, [estudianteId]);
        return rows;
    }
    static async findById(id) {
        const [rows] = await promisePool.query(`SELECT p.*, cu.numero_cuota, cu.pension_id, pe.mes as pension_mes, CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre FROM pagos p LEFT JOIN cuotas cu ON p.cuota_id = cu.id LEFT JOIN pensiones pe ON cu.pension_id = pe.id LEFT JOIN estudiantes est ON p.estudiante_id = est.id WHERE p.id = ?`, [id]);
        return rows[0] || null;
    }
    static async create(data) {
        const { estudiante_id, cuota_id, monto, fecha_pago, medio_pago, tipo_pago, estado, referencia } = data;
        if (!estudiante_id) throw new Error('El estudiante es requerido');
        if (!monto || Number(monto) <= 0) throw new Error('El monto debe ser mayor a 0');
        let cuota = null;
        if (cuota_id) {
            const [cuotaRows] = await promisePool.query('SELECT * FROM cuotas WHERE id = ?', [cuota_id]);
            cuota = cuotaRows[0];
            if (!cuota) throw new Error('La cuota indicada no existe');
            if (cuota.estado === 'PAGADA') throw new Error('Esta cuota ya se encuentra pagada en su totalidad');
        }
        const [result] = await promisePool.query(`INSERT INTO pagos (estudiante_id, cuota_id, fecha_pago, monto, tipo_pago, medio_pago, referencia, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [estudiante_id, cuota_id || null, fecha_pago || new Date().toISOString().split('T')[0], monto, tipo_pago || 'PENSION', medio_pago || 'EFECTIVO', referencia || null, estado || 'COMPLETADO']);
        const pagoId = result.insertId;
        if (cuota && (estado || 'COMPLETADO') === 'COMPLETADO') {
            const nuevoMontoPagado = parseFloat(cuota.monto_pagado || 0) + parseFloat(monto);
            let nuevoSaldo = parseFloat(cuota.monto) - nuevoMontoPagado;
            if (nuevoSaldo < 0) nuevoSaldo = 0;
            const nuevoEstadoCuota = nuevoSaldo <= 0 ? 'PAGADA' : 'PARCIAL';
            await promisePool.query(`UPDATE cuotas SET monto_pagado = ?, saldo_pendiente = ?, estado = ?, fecha_pago = ?, metodo_pago = ?, comprobante_pago = ?, updated_at = NOW() WHERE id = ?`, [nuevoMontoPagado, nuevoSaldo, nuevoEstadoCuota, fecha_pago || new Date().toISOString().split('T')[0], medio_pago || 'EFECTIVO', referencia || null, cuota.id]);
            if (cuota.pension_id) {
                const [cuotasPension] = await promisePool.query('SELECT estado FROM cuotas WHERE pension_id = ?', [cuota.pension_id]);
                const todasPagadas = cuotasPension.length > 0 && cuotasPension.every((c) => c.estado === 'PAGADA');
                await promisePool.query('UPDATE pensiones SET estado = ?, updated_at = NOW() WHERE id = ?', [todasPagadas ? 'PAGADA' : 'PENDIENTE', cuota.pension_id]);
            }
        }
        return pagoId;
    }
    static async update(id, data) {
        const fields = [];
        const params = [];
        ['monto', 'fecha_pago', 'medio_pago', 'tipo_pago', 'estado', 'referencia'].forEach((key) => {
            if (data[key] !== undefined) { fields.push(`${key} = ?`); params.push(data[key]); }
        });
        if (fields.length === 0) return this.findById(id);
        params.push(id);
        await promisePool.query(`UPDATE pagos SET ${fields.join(', ')} WHERE id = ?`, params);
        return this.findById(id);
    }
    static async delete(id) {
        const [result] = await promisePool.query('DELETE FROM pagos WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
    static async getStats(filters = {}) {
        const { fecha_inicio, fecha_fin } = filters;
        let query = `SELECT COUNT(*) as total, SUM(CASE WHEN estado = 'COMPLETADO' THEN 1 ELSE 0 END) as completados, SUM(CASE WHEN estado = 'PENDIENTE' THEN 1 ELSE 0 END) as pendientes, SUM(CASE WHEN estado = 'CANCELADO' THEN 1 ELSE 0 END) as cancelados, SUM(monto) as total_monto, SUM(CASE WHEN estado = 'COMPLETADO' THEN monto ELSE 0 END) as total_pagado, SUM(CASE WHEN estado = 'PENDIENTE' THEN monto ELSE 0 END) as total_pendiente FROM pagos WHERE 1=1`;
        const params = [];
        if (fecha_inicio) { query += ' AND fecha_pago >= ?'; params.push(fecha_inicio); }
        if (fecha_fin) { query += ' AND fecha_pago <= ?'; params.push(fecha_fin); }
        const [rows] = await promisePool.query(query, params);
        return rows[0] || { total: 0, completados: 0, pendientes: 0, cancelados: 0, total_monto: 0, total_pagado: 0, total_pendiente: 0 };
    }
    static async getIngresosMensuales(limit = 12) {
        const [rows] = await promisePool.query(`SELECT DATE_FORMAT(fecha_pago, '%Y-%m') as mes, DATE_FORMAT(fecha_pago, '%b %Y') as mes_nombre, COUNT(*) as cantidad, SUM(monto) as total FROM pagos WHERE estado = 'COMPLETADO' AND fecha_pago >= DATE_SUB(CURDATE(), INTERVAL ? MONTH) GROUP BY DATE_FORMAT(fecha_pago, '%Y-%m'), DATE_FORMAT(fecha_pago, '%b %Y') ORDER BY mes DESC`, [limit]);
        return rows;
    }
    static async getCartera() {
        const [rows] = await promisePool.query(`SELECT COUNT(*) as total_pendientes, SUM(saldo_pendiente) as total_pendiente, COUNT(CASE WHEN DATEDIFF(CURDATE(), fecha_vencimiento) > 30 AND estado != 'PAGADA' THEN 1 END) as vencidas, SUM(CASE WHEN DATEDIFF(CURDATE(), fecha_vencimiento) > 30 AND estado != 'PAGADA' THEN saldo_pendiente ELSE 0 END) as total_vencido FROM cuotas WHERE estado != 'PAGADA'`);
        return rows[0] || { total_pendientes: 0, total_pendiente: 0, vencidas: 0, total_vencido: 0 };
    }
    static async getRecientes(limit = 10) {
        const [rows] = await promisePool.query(`SELECT p.*, CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre, est.codigo as estudiante_codigo FROM pagos p LEFT JOIN estudiantes est ON p.estudiante_id = est.id ORDER BY p.fecha_pago DESC, p.id DESC LIMIT ?`, [Number(limit)]);
        return rows;
    }
}

class FichaMedicaModel {
    static async findByEstudianteId(estudianteId) {
        const [rows] = await promisePool.query(`SELECT fm.*, e.nombres as estudiante_nombres, e.apellidos as estudiante_apellidos FROM fichas_medicas fm LEFT JOIN estudiantes e ON fm.estudiante_id = e.id WHERE fm.estudiante_id = ?`, [estudianteId]);
        return rows[0] || null;
    }
    static async upsert(estudianteId, data) {
        const existing = await this.findByEstudianteId(estudianteId);
        const fields = {
            tipo_sangre: data.tipo_sangre || null, alergias: data.alergias || null,
            condiciones_medicas: data.condiciones_medicas || null, medicamentos_actuales: data.medicamentos_actuales || null,
            discapacidades: data.discapacidades || null, contacto_emergencia_nombre: data.contacto_emergencia_nombre || null,
            contacto_emergencia_telefono: data.contacto_emergencia_telefono || null, contacto_emergencia_relacion: data.contacto_emergencia_relacion || null,
            seguro_medico: data.seguro_medico || null, numero_poliza: data.numero_poliza || null,
            medico_tratante: data.medico_tratante || null, telefono_medico: data.telefono_medico || null,
            observaciones: data.observaciones || null,
        };
        if (existing) {
            const setClauses = Object.keys(fields).map((k) => `${k} = ?`).join(', ');
            const values = [...Object.values(fields), estudianteId];
            await promisePool.query(`UPDATE fichas_medicas SET ${setClauses}, updated_at = NOW() WHERE estudiante_id = ?`, values);
            return this.findByEstudianteId(estudianteId);
        }
        const columns = ['estudiante_id', ...Object.keys(fields)];
        const values = [estudianteId, ...Object.values(fields)];
        const placeholders = columns.map(() => '?').join(', ');
        await promisePool.query(`INSERT INTO fichas_medicas (${columns.join(', ')}) VALUES (${placeholders})`, values);
        return this.findByEstudianteId(estudianteId);
    }
    static async delete(estudianteId) {
        const [result] = await promisePool.query('DELETE FROM fichas_medicas WHERE estudiante_id = ?', [estudianteId]);
        return result.affectedRows > 0;
    }
}

class HorarioModel {
    static async findByEstudianteId(estudianteId) {
        const [rows] = await promisePool.query(
            `SELECT h.*, c.nombre as curso_nombre, c.codigo as curso_codigo FROM horarios h LEFT JOIN cursos c ON h.curso_id = c.id WHERE h.estudiante_id = ? AND h.activo = 1 ORDER BY CASE h.dia_semana WHEN 'LUNES' THEN 1 WHEN 'MARTES' THEN 2 WHEN 'MIERCOLES' THEN 3 WHEN 'JUEVES' THEN 4 WHEN 'VIERNES' THEN 5 WHEN 'SABADO' THEN 6 WHEN 'DOMINGO' THEN 7 ELSE 99 END, h.hora_inicio`,
            [estudianteId]
        );
        return rows;
    }
    static async findById(id) {
        const [rows] = await promisePool.query(
            `SELECT h.*, c.nombre as curso_nombre, c.codigo as curso_codigo FROM horarios h LEFT JOIN cursos c ON h.curso_id = c.id WHERE h.id = ?`,
            [id]
        );
        return rows[0] || null;
    }
    static async create(data) {
        const { estudiante_id, curso_id, dia_semana, hora_inicio, hora_fin, aula, docente_nombre, observaciones } = data;
        const [result] = await promisePool.query(
            `INSERT INTO horarios (estudiante_id, curso_id, dia_semana, hora_inicio, hora_fin, aula, docente_nombre, observaciones) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [estudiante_id, curso_id || null, dia_semana, hora_inicio, hora_fin, aula || null, docente_nombre || null, observaciones || null]
        );
        return result.insertId;
    }
    static async update(id, data) {
        const fields = [];
        const values = [];
        const allowedFields = ['curso_id', 'dia_semana', 'hora_inicio', 'hora_fin', 'aula', 'docente_nombre', 'observaciones', 'activo'];
        allowedFields.forEach((field) => {
            if (data[field] !== undefined) { fields.push(`${field} = ?`); values.push(data[field]); }
        });
        if (fields.length === 0) return false;
        values.push(id);
        const [result] = await promisePool.query(`UPDATE horarios SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
        return result.affectedRows > 0;
    }
    static async delete(id) {
        const [result] = await promisePool.query('UPDATE horarios SET activo = 0 WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
}

// ==================== SUCURSAL MODEL ====================
class SucursalModel {
    static async findAll() {
        const [rows] = await promisePool.query('SELECT * FROM sucursales ORDER BY nombre, zona');
        return rows;
    }
    static async findById(id) {
        const [rows] = await promisePool.query('SELECT * FROM sucursales WHERE id = ?', [id]);
        return rows[0];
    }
    static async create(data) {
        const { nombre, zona, direccion, telefono, email, horario_apertura, horario_cierre, activo } = data;
        const [result] = await promisePool.query('INSERT INTO sucursales (nombre, zona, direccion, telefono, email, horario_apertura, horario_cierre, activo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [nombre, zona, direccion || null, telefono || null, email || null, horario_apertura || '07:00', horario_cierre || '16:00', activo === false ? 0 : 1]);
        return result.insertId;
    }
    static async update(id, data) {
        const allowedFields = ['nombre', 'zona', 'direccion', 'telefono', 'email', 'horario_apertura', 'horario_cierre', 'activo'];
        const fields = []; const values = [];
        allowedFields.forEach((field) => { if (data[field] !== undefined) { fields.push(`${field} = ?`); values.push(data[field]); } });
        if (fields.length === 0) return false;
        values.push(id);
        const [result] = await promisePool.query(`UPDATE sucursales SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values);
        return result.affectedRows > 0;
    }
    static async delete(id) {
        const [result] = await promisePool.query('UPDATE sucursales SET activo = 0 WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
    static async getStats(id) {
        const [est] = await promisePool.query('SELECT COUNT(*) as total FROM estudiantes WHERE sucursal_id = ? AND activo = 1', [id]);
        const [doc] = await promisePool.query('SELECT COUNT(*) as total FROM docentes WHERE sucursal_id = ? AND activo = 1', [id]);
        const [cur] = await promisePool.query('SELECT COUNT(*) as total FROM cursos c INNER JOIN docentes d ON c.docente_id = d.id WHERE d.sucursal_id = ? AND c.activo = 1', [id]);
        return { estudiantes: est[0].total, docentes: doc[0].total, cursos: cur[0].total };
    }
}

// ==================== HORARIO GENERAL MODEL ====================
class HorarioGeneralModel {
    static async findAll(filters = {}) {
        let query = `SELECT hg.id, hg.sucursal_id, hg.grado_id, hg.seccion_id, hg.curso_id, hg.docente_id, hg.dia_semana as dia, hg.hora_inicio, hg.hora_fin, hg.aula, hg.materia, hg.observaciones, hg.activo, d.nombres as docente_nombres, d.apellidos as docente_apellidos, c.nombre as curso_nombre, s.nombre as sucursal_nombre FROM horarios_generales hg LEFT JOIN docentes d ON hg.docente_id = d.id LEFT JOIN cursos c ON hg.curso_id = c.id LEFT JOIN sucursales s ON hg.sucursal_id = s.id WHERE 1=1`;
        const params = [];
        if (filters.sucursal_id) { query += ' AND hg.sucursal_id = ?'; params.push(filters.sucursal_id); }
        if (filters.docente_id) { query += ' AND hg.docente_id = ?'; params.push(filters.docente_id); }
        if (filters.dia) { query += ' AND hg.dia_semana = ?'; params.push(filters.dia); }
        if (filters.curso_id) { query += ' AND hg.curso_id = ?'; params.push(filters.curso_id); }
        query += ' ORDER BY CASE hg.dia_semana WHEN "LUNES" THEN 1 WHEN "MARTES" THEN 2 WHEN "MIERCOLES" THEN 3 WHEN "JUEVES" THEN 4 WHEN "VIERNES" THEN 5 WHEN "SABADO" THEN 6 WHEN "DOMINGO" THEN 7 ELSE 8 END, hg.hora_inicio';
        const [rows] = await promisePool.query(query, params);
        return rows;
    }
    static async findById(id) {
        const [rows] = await promisePool.query('SELECT hg.*, hg.dia_semana as dia FROM horarios_generales hg WHERE hg.id = ?', [id]);
        return rows[0];
    }
    static async getByDocente(docenteId) {
        const [rows] = await promisePool.query(`SELECT hg.id, hg.sucursal_id, hg.curso_id, hg.docente_id, hg.dia_semana as dia, hg.hora_inicio, hg.hora_fin, hg.aula, hg.materia, hg.activo, c.nombre as curso_nombre FROM horarios_generales hg LEFT JOIN cursos c ON hg.curso_id = c.id WHERE hg.docente_id = ? ORDER BY CASE hg.dia_semana WHEN "LUNES" THEN 1 WHEN "MARTES" THEN 2 WHEN "MIERCOLES" THEN 3 WHEN "JUEVES" THEN 4 WHEN "VIERNES" THEN 5 WHEN "SABADO" THEN 6 WHEN "DOMINGO" THEN 7 ELSE 8 END, hg.hora_inicio`, [docenteId]);
        return rows;
    }
    static async create(data) {
        const { dia, hora_inicio, hora_fin, docente_id, curso_id, sucursal_id, materia, aula, activo } = data;
        const [result] = await promisePool.query('INSERT INTO horarios_generales (dia_semana, hora_inicio, hora_fin, docente_id, curso_id, sucursal_id, materia, aula, activo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [dia, hora_inicio, hora_fin, docente_id || null, curso_id || null, sucursal_id || null, materia || null, aula || null, activo === false ? 0 : 1]);
        return result.insertId;
    }
    static async update(id, data) {
        const fieldMap = { dia: 'dia_semana', hora_inicio: 'hora_inicio', hora_fin: 'hora_fin', docente_id: 'docente_id', curso_id: 'curso_id', sucursal_id: 'sucursal_id', materia: 'materia', aula: 'aula', activo: 'activo' };
        const fields = []; const values = [];
        Object.keys(fieldMap).forEach((field) => { if (data[field] !== undefined) { fields.push(`${fieldMap[field]} = ?`); values.push(data[field]); } });
        if (fields.length === 0) return false;
        values.push(id);
        const [result] = await promisePool.query(`UPDATE horarios_generales SET ${fields.join(', ')} WHERE id = ?`, values);
        return result.affectedRows > 0;
    }
    static async delete(id) {
        const [result] = await promisePool.query('DELETE FROM horarios_generales WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }
}


/* ================================================================== */
/* CONTROLADORES (réplicas exactas del backend)                        */
/* ================================================================== */

const safe = (p, fallback) => p.catch(() => fallback);

const authCtrl = {
    async login(body) {
        const { username, password } = body;
        if (!username || !password) return badRequest('Username y password son requeridos');
        const user = await UsuarioModel.findByUsernameOrEmail(username);
        if (!user) return unauthorized();
        const isValid = await UsuarioModel.validatePassword(password, user.password);
        if (!isValid) return unauthorized();
        await UsuarioModel.updateLastLogin(user.id);
        const token = generateToken({ id: user.id, username: user.username, rol: user.rol });
        const refreshToken = generateToken({ id: user.id });
        const { password: _, ...userData } = user;
        return ok({ user: userData, token, refreshToken });
    },
    async me(headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const user = await UsuarioModel.findById(auth.user.id);
        if (!user) return notFound('Usuario no encontrado');
        return ok(user);
    },
    async register(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        const { username, email, password, nombres, apellidos, rol } = body;
        if (!username || !email || !password || !nombres || !apellidos) return badRequest('Todos los campos son requeridos');
        const existingUser = await UsuarioModel.findByUsername(username);
        if (existingUser) return badRequest('El nombre de usuario ya está en uso');
        const existingEmail = await UsuarioModel.findByEmail(email);
        if (existingEmail) return badRequest('El email ya está registrado');
        const id = await UsuarioModel.create({ username, email, password, nombres, apellidos, rol: rol || 'ADMIN' });
        const user = await UsuarioModel.findById(id);
        return created(user, 'Usuario creado exitosamente');
    },
    async changePassword(body, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const { currentPassword, newPassword } = body;
        if (!currentPassword || !newPassword) return badRequest('Debe proporcionar la contraseña actual y la nueva contraseña');
        if (newPassword.length < 6) return badRequest('La nueva contraseña debe tener al menos 6 caracteres');
        const user = await UsuarioModel.findByUsername(auth.user.username);
        if (!user) return notFound('Usuario no encontrado');
        const isValid = await UsuarioModel.validatePassword(currentPassword, user.password);
        if (!isValid) return unauthorized('Contraseña actual incorrecta');
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await promisePool.query('UPDATE usuarios SET password = ? WHERE id = ?', [hashedPassword, user.id]);
        return ok(null, { message: 'Contraseña actualizada exitosamente' });
    },
    async updateProfile(body, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const { nombres, apellidos, email, foto_url } = body;
        if (!nombres || !apellidos || !email) return badRequest('Nombres, apellidos y email son requeridos');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return badRequest('El email no es válido');
        // Verificar que el email no esté en uso por otro usuario
        const [existing] = await promisePool.query('SELECT id FROM usuarios WHERE email = ? AND id != ?', [email, auth.user.id]);
        if (existing.length > 0) return badRequest('El email ya está en uso por otro usuario');
        await UsuarioModel.update(auth.user.id, { nombres, apellidos, email, foto_url });
        const updated = await UsuarioModel.findById(auth.user.id);
        return ok(updated, { message: 'Perfil actualizado exitosamente' });
    },
    async logout() {
        return ok(null, { message: 'Sesión cerrada exitosamente' });
    },
};

const dashboardCtrl = {
    async general(headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const [estudiantesStats, docentesStats, cursosStats, asistenciasStats, pagosStats] = await Promise.all([
                safe(EstudianteModel.getStats(), { total: 0, activos: 0, inactivos: 0, egresados: 0, retirados: 0 }),
                safe(DocenteModel.getStats(), { total: 0, activos: 0, inactivos: 0 }),
                safe(CursoModel.getStats(), { total: 0, total_horas: 0 }),
                safe(AsistenciaModel.getStats(), { total: 0, presentes: 0, ausentes: 0, tardanzas: 0, justificados: 0 }),
                safe(PagoModel.getStats(), { total: 0, completados: 0, pendientes: 0, cancelados: 0, total_monto: 0, total_pagado: 0, total_pendiente: 0 }),
            ]);
            return ok({
                estudiantes: { total: Number(estudiantesStats.total) || 0, activos: Number(estudiantesStats.activos) || 0, inactivos: Number(estudiantesStats.inactivos) || 0, egresados: Number(estudiantesStats.egresados) || 0, retirados: Number(estudiantesStats.retirados) || 0 },
                docentes: { total: Number(docentesStats.total) || 0, activos: Number(docentesStats.activos) || 0, inactivos: Number(docentesStats.inactivos) || 0 },
                cursos: { total: Number(cursosStats.total) || 0, total_horas: Number(cursosStats.total_horas) || 0 },
                pagos: { total: Number(pagosStats.total) || 0, completados: Number(pagosStats.completados) || 0, pendientes: Number(pagosStats.pendientes) || 0, cancelados: Number(pagosStats.cancelados) || 0, total_monto: Number(pagosStats.total_monto) || 0, total_pagado: Number(pagosStats.total_pagado) || 0, total_pendiente: Number(pagosStats.total_pendiente) || 0 },
                asistencias: { total: Number(asistenciasStats.total) || 0, presentes: Number(asistenciasStats.presentes) || 0, ausentes: Number(asistenciasStats.ausentes) || 0, tardanzas: Number(asistenciasStats.tardanzas) || 0, justificados: Number(asistenciasStats.justificados) || 0 },
            });
        } catch (e) { return err(500, 'Error al obtener datos del dashboard'); }
    },
    async academic(headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR');
        if (auth.error) return auth.error;
        try {
            const [estudiantesPorGrado, rendimientoGeneral, asistenciasRecientes] = await Promise.all([
                safe(EstudianteModel.getByGrado(), []),
                safe(EstudianteModel.getRendimientoGeneral(), { promedio: 0, aprobados: 0, desaprobados: 0 }),
                safe(AsistenciaModel.getRecientes(10), []),
            ]);
            const recientesMap = {};
            (asistenciasRecientes || []).forEach((a) => {
                const f = a.fecha;
                if (!recientesMap[f]) recientesMap[f] = { fecha: f, presentes: 0, ausentes: 0, tardanzas: 0, justificados: 0 };
                if (a.tipo === 'P') recientesMap[f].presentes += 1;
                else if (a.tipo === 'FI') recientesMap[f].ausentes += 1;
                else if (a.tipo === 'T') recientesMap[f].tardanzas += 1;
                else if (a.tipo === 'FJ') recientesMap[f].justificados += 1;
            });
            const asistenciasResumen = Object.values(recientesMap).slice(0, 7);
            return ok({
                estudiantes_por_grado: (estudiantesPorGrado || []).map((g) => ({ grado: g.grado, total: Number(g.total) || 0 })),
                rendimiento_general: { promedio: Number(rendimientoGeneral.promedio) || 0, aprobados: Number(rendimientoGeneral.aprobados) || 0, desaprobados: Number(rendimientoGeneral.desaprobados) || 0 },
                asistencias_recientes: asistenciasResumen,
            });
        } catch (e) { return err(500, 'Error al obtener datos académicos'); }
    },
    async financial(headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'FINANZAS');
        if (auth.error) return auth.error;
        try {
            const [ingresos, cartera, pagosRecientes, pensionStats] = await Promise.all([
                safe(PagoModel.getIngresosMensuales(12), []),
                safe(PagoModel.getCartera(), { total_pendientes: 0, total_pendiente: 0, vencidas: 0, total_vencido: 0 }),
                safe(PagoModel.getRecientes(10), []),
                safe(PensionModel.getEstadisticas(), { total: 0, pagadas: 0, pendientes: 0, vencidas: 0, monto_total: 0, monto_pagado: 0, monto_pendiente: 0 }),
            ]);
            return ok({
                ingresos_mensuales: (ingresos || []).map((i) => ({ mes: i.mes, mes_nombre: i.mes_nombre, cantidad: Number(i.cantidad) || 0, total: Number(i.total) || 0 })),
                cartera: { total_pendientes: Number(cartera.total_pendientes) || 0, total_pendiente: Number(cartera.total_pendiente) || 0, vencidas: Number(cartera.vencidas) || 0, total_vencido: Number(cartera.total_vencido) || 0 },
                pensiones: { total: Number(pensionStats.total) || 0, pagadas: Number(pensionStats.pagadas) || 0, pendientes: Number(pensionStats.pendientes) || 0, vencidas: Number(pensionStats.vencidas) || 0, monto_total: Number(pensionStats.monto_total) || 0, monto_pagado: Number(pensionStats.monto_pagado) || 0, monto_pendiente: Number(pensionStats.monto_pendiente) || 0 },
                pagos_recientes: (pagosRecientes || []).map((p) => ({ id: p.id, fecha: p.fecha_pago, estudiante: p.estudiante_nombre, monto: Number(p.monto) || 0, estado: p.estado })),
            });
        } catch (e) { return err(500, 'Error al obtener datos financieros'); }
    },
};

const estudianteCtrl = {
    async getAll(query, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA', 'DOCENTE', 'ESTUDIANTE', 'PADRE');
        if (auth.error) return auth.error;
        try {
            const { search, grado_id, estado, page = 1, limit = 20 } = query;
            const offset = (page - 1) * limit;
            const estudiantes = await EstudianteModel.findAll({ search, grado_id, estado, limit: parseInt(limit), offset: parseInt(offset) });
            const total = await EstudianteModel.count({ search, grado_id, estado });
            return ok(estudiantes || [], { pagination: { page: parseInt(page), limit: parseInt(limit), total: total || 0, pages: Math.ceil((total || 0) / limit) } });
        } catch (e) { return err(500, 'Error al obtener estudiantes'); }
    },
    async getById(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        if (isNaN(id)) return badRequest('ID inválido');
        const estudiante = await EstudianteModel.findById(id);
        if (!estudiante) return notFound('Estudiante no encontrado');
        return ok(estudiante);
    },
    async create(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            body.codigo = await EstudianteModel.getNextCodigo();
            const existingDoc = await EstudianteModel.findByDocumento(body.numero_documento);
            if (existingDoc) return badRequest('El número de documento ya está registrado');
            const id = await EstudianteModel.create(body);
            const estudiante = await EstudianteModel.findById(id);
            return created(estudiante, 'Estudiante creado exitosamente');
        } catch (e) { return err(500, 'Error al crear estudiante'); }
    },
    async update(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const exists = await EstudianteModel.findById(id);
            if (!exists) return notFound('Estudiante no encontrado');
            const updated = await EstudianteModel.update(id, body);
            if (!updated) return badRequest('No se pudo actualizar el estudiante');
            const estudiante = await EstudianteModel.findById(id);
            return ok(estudiante, { message: 'Estudiante actualizado exitosamente' });
        } catch (e) { return err(500, 'Error al actualizar estudiante'); }
    },
    async delete(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const exists = await EstudianteModel.findById(id);
            if (!exists) return notFound('Estudiante no encontrado');
            await EstudianteModel.delete(id);
            return ok(null, { message: 'Estudiante eliminado exitosamente' });
        } catch (e) { return err(500, 'Error al eliminar estudiante'); }
    },
    async getStats(headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const stats = await EstudianteModel.getStats();
            return ok(stats || { total: 0, activos: 0, inactivos: 0, egresados: 0, retirados: 0 });
        } catch (e) { return err(500, 'Error al obtener estadísticas'); }
    },
    async getExpediente(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        if (isNaN(id)) return badRequest('ID inválido');
        try {
            const estudiante = await EstudianteModel.findById(id);
            if (!estudiante) return notFound('Estudiante no encontrado');
            const [notas, asistencias, pagos, pensiones, fichaMedica, horarios] = await Promise.all([
                safe(NotaModel.findByEstudianteId(id), []),
                safe(AsistenciaModel.findByEstudianteId(id), []),
                safe(PagoModel.findByEstudianteId(id), []),
                safe(PensionModel.findByEstudianteId(id), []),
                safe(FichaMedicaModel.findByEstudianteId(id), null),
                safe(HorarioModel.findByEstudianteId(id), []),
            ]);
            const totalAsistencias = asistencias.length;
            const presentes = asistencias.filter((a) => a.tipo === 'P' || a.tipo === 'PRESENTE').length;
            const porcentajeAsistencia = totalAsistencias > 0 ? Number(((presentes / totalAsistencias) * 100).toFixed(1)) : null;
            const notasConValor = notas.filter((n) => n.nota !== null && n.nota !== undefined);
            const promedioNotas = notasConValor.length > 0 ? Number((notasConValor.reduce((sum, n) => sum + Number(n.nota), 0) / notasConValor.length).toFixed(2)) : null;
            const totalPagado = pagos.filter((p) => p.estado === 'COMPLETADO' || p.estado === 'COMPLETED').reduce((sum, p) => sum + Number(p.monto || 0), 0);
            return ok({
                estudiante,
                academico: { notas, promedio: promedioNotas },
                asistencia: { registros: asistencias, porcentaje: porcentajeAsistencia, total_registros: totalAsistencias, presentes },
                financiero: { pensiones, pagos, total_pagado: Number(totalPagado.toFixed(2)) },
                ficha_medica: fichaMedica,
                horarios,
            });
        } catch (e) { return err(500, 'Error al obtener el expediente del estudiante'); }
    },
    async getSiguienteCodigo(headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const codigo = await EstudianteModel.getNextCodigo();
            return ok({ codigo });
        } catch (e) { return err(500, 'Error al generar el siguiente código'); }
    },
    async uploadFoto(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const estudiante = await EstudianteModel.findById(id);
            if (!estudiante) return notFound('Estudiante no encontrado');
            const { foto } = body;
            if (!foto) return badRequest('No se envió ninguna imagen');
            const fotoUrl = foto.startsWith('data:') ? foto : `data:image/png;base64,${foto}`;
            await EstudianteModel.updateFoto(id, fotoUrl);
            return ok({ foto_url: fotoUrl }, { message: 'Foto de perfil actualizada exitosamente' });
        } catch (e) { return err(400, e.message || 'Error al subir la foto'); }
    },
    async uploadEncargadoFoto(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const estudiante = await EstudianteModel.findById(id);
            if (!estudiante) return notFound('Estudiante no encontrado');
            const { lado, foto } = body;
            if (!foto) return badRequest('No se envi\u00f3 ninguna imagen');
            if (!lado || (lado !== 'frontal' && lado !== 'posterior')) return badRequest('Debe especificar lado: frontal o posterior');
            const fotoUrl = foto.startsWith('data:') ? foto : `data:image/png;base64,${foto}`;
            const updateData = lado === 'frontal' ? { encargado_foto_frontal: fotoUrl } : { encargado_foto_posterior: fotoUrl };
            await EstudianteModel.update(id, updateData);
            return ok(updateData, { message: `C\u00e9dula ${lado} del encargado actualizada exitosamente` });
        } catch (e) { return err(400, e.message || 'Error al subir la c\u00e9dula del encargado'); }
    },
};

const docenteCtrl = {
    async getAll(query, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE');
        if (auth.error) return auth.error;
        try {
            const { search, especialidad, estado } = query;
            const docentes = await DocenteModel.findAll({ search, especialidad, estado });
            return ok(docentes || [], { count: (docentes || []).length });
        } catch (e) { return err(500, 'Error al obtener docentes'); }
    },
    async getById(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const docente = await DocenteModel.findById(id);
        if (!docente) return notFound('Docente no encontrado');
        return ok(docente);
    },
    async create(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            body.codigo = await DocenteModel.getNextCodigo();
            const id = await DocenteModel.create(body);
            const docente = await DocenteModel.findById(id);
            return created(docente, 'Docente creado exitosamente');
        } catch (e) { return err(500, 'Error al crear docente'); }
    },
    async update(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const exists = await DocenteModel.findById(id);
            if (!exists) return notFound('Docente no encontrado');
            const updated = await DocenteModel.update(id, body);
            if (!updated) return badRequest('No se pudo actualizar el docente');
            const docente = await DocenteModel.findById(id);
            return ok(docente, { message: 'Docente actualizado exitosamente' });
        } catch (e) { return err(500, 'Error al actualizar docente'); }
    },
    async delete(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const exists = await DocenteModel.findById(id);
            if (!exists) return notFound('Docente no encontrado');
            await DocenteModel.delete(id);
            return ok(null, { message: 'Docente eliminado exitosamente' });
        } catch (e) { return err(500, 'Error al eliminar docente'); }
    },
    async getStats(headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA');
        if (auth.error) return auth.error;
        const stats = await DocenteModel.getStats();
        return ok(stats || { total: 0, activos: 0, inactivos: 0 });
    },
    async getCursos(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const cursos = await DocenteModel.getCursos(id);
        return ok(cursos || []);
    },
    async getSiguienteCodigo(headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        const codigo = await DocenteModel.getNextCodigo();
        return ok({ codigo });
    },
    async uploadFoto(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const docente = await DocenteModel.findById(id);
            if (!docente) return notFound('Docente no encontrado');
            const { foto } = body;
            if (!foto) return badRequest('No se envió ninguna imagen');
            const fotoUrl = foto.startsWith('data:') ? foto : `data:image/png;base64,${foto}`;
            await DocenteModel.updateFoto(id, fotoUrl);
            return ok({ foto_url: fotoUrl }, { message: 'Foto de perfil actualizada exitosamente' });
        } catch (e) { return err(400, e.message || 'Error al subir la foto'); }
    },
    async getProfile(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        try {
            const docente = await DocenteModel.findById(id);
            if (!docente) return notFound('Docente no encontrado');
            const [linkedUser, cursos, asistencias] = await Promise.all([
                safe(DocenteModel.getLinkedUser(id), null),
                safe(DocenteModel.getCursos(id), []),
                safe(DocenteModel.getAsistenciasRegistradas(id, 50), []),
            ]);
            return ok({ docente, usuario: linkedUser, cursos, asistencias_registradas: asistencias });
        } catch (e) { return err(500, 'Error al obtener el perfil del docente'); }
    },
    async getAsistencias(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        try {
            const docente = await DocenteModel.findById(id);
            if (!docente) return notFound('Docente no encontrado');
            const asistencias = await DocenteModel.getAsistenciasRegistradas(id, 200);
            return ok(asistencias || [], { count: (asistencias || []).length });
        } catch (e) { return err(500, 'Error al obtener asistencias del docente'); }
    },
};

const cursoCtrl = {
    async getAll(query, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const { search, grado_id, docente_id } = query;
        const cursos = await CursoModel.findAll({ search, grado_id, docente_id });
        return ok(cursos || [], { count: (cursos || []).length });
    },
    async getById(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const curso = await CursoModel.findById(id);
        if (!curso) return notFound('Curso no encontrado');
        return ok(curso);
    },
    async create(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR');
        if (auth.error) return auth.error;
        try {
            const existing = await CursoModel.findByCodigo(body.codigo);
            if (existing) return badRequest('El código de curso ya existe');
            const id = await CursoModel.create(body);
            const curso = await CursoModel.findById(id);
            return created(curso, 'Curso creado exitosamente');
        } catch (e) { return err(500, 'Error al crear curso'); }
    },
    async update(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR');
        if (auth.error) return auth.error;
        try {
            const exists = await CursoModel.findById(id);
            if (!exists) return notFound('Curso no encontrado');
            const updated = await CursoModel.update(id, body);
            if (!updated) return badRequest('No se pudo actualizar el curso');
            const curso = await CursoModel.findById(id);
            return ok(curso, { message: 'Curso actualizado exitosamente' });
        } catch (e) { return err(500, 'Error al actualizar curso'); }
    },
    async delete(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const exists = await CursoModel.findById(id);
            if (!exists) return notFound('Curso no encontrado');
            await CursoModel.delete(id);
            return ok(null, { message: 'Curso eliminado exitosamente' });
        } catch (e) { return err(500, 'Error al eliminar curso'); }
    },
    async getEstudiantes(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const estudiantes = await CursoModel.getEstudiantes(id);
        return ok(estudiantes || []);
    },
};

const evaluacionCtrl = {
    async getAll(query, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const { curso_id, estado, tipo } = query;
        const evaluaciones = await EvaluacionModel.findAll({ curso_id, estado, tipo });
        return ok(evaluaciones || [], { count: (evaluaciones || []).length });
    },
    async getById(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const evaluacion = await EvaluacionModel.findById(id);
        if (!evaluacion) return notFound('Evaluación no encontrada');
        return ok(evaluacion);
    },
    async create(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE');
        if (auth.error) return auth.error;
        try {
            const existing = await EvaluacionModel.findByCodigo(body.codigo);
            if (existing) return badRequest('El código de evaluación ya existe');
            const id = await EvaluacionModel.create(body);
            const evaluacion = await EvaluacionModel.findById(id);
            return created(evaluacion, 'Evaluación creada exitosamente');
        } catch (e) { return err(500, 'Error al crear evaluación'); }
    },
    async update(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE');
        if (auth.error) return auth.error;
        try {
            const exists = await EvaluacionModel.findById(id);
            if (!exists) return notFound('Evaluación no encontrada');
            const updated = await EvaluacionModel.update(id, body);
            if (!updated) return badRequest('No se pudo actualizar la evaluación');
            const evaluacion = await EvaluacionModel.findById(id);
            return ok(evaluacion, { message: 'Evaluación actualizada exitosamente' });
        } catch (e) { return err(500, 'Error al actualizar evaluación'); }
    },
    async delete(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const exists = await EvaluacionModel.findById(id);
            if (!exists) return notFound('Evaluación no encontrada');
            await EvaluacionModel.delete(id);
            return ok(null, { message: 'Evaluación eliminada exitosamente' });
        } catch (e) { return err(500, 'Error al eliminar evaluación'); }
    },
    async getNotas(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const notas = await EvaluacionModel.getNotas(id);
        return ok(notas || []);
    },
    async getNotasByEstudiante(query, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const { estudiante_id } = query;
        if (!estudiante_id) return badRequest('estudiante_id es requerido');
        const notas = await NotaModel.findByEstudianteId(estudiante_id);
        return ok(notas || []);
    },
    async registrarNotas(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE');
        if (auth.error) return auth.error;
        try {
            const evaluacion = await EvaluacionModel.findById(id);
            if (!evaluacion) return notFound('Evaluación no encontrada');
            const { notas } = body;
            if (!Array.isArray(notas) || notas.length === 0) return badRequest('Debe enviar un arreglo "notas" con al menos un registro');
            const puntajeMaximo = Number(evaluacion.puntaje_maximo) || 20;
            const resultados = [];
            const errores = [];
            for (const item of notas) {
                const { estudiante_id, nota, comentario } = item || {};
                if (!estudiante_id) { errores.push({ estudiante_id, message: 'estudiante_id es requerido' }); continue; }
                if (nota === undefined || nota === null || nota === '') { errores.push({ estudiante_id, message: 'La nota es requerida' }); continue; }
                const notaNum = Number(nota);
                if (Number.isNaN(notaNum) || notaNum < 0 || notaNum > puntajeMaximo) { errores.push({ estudiante_id, message: `La nota debe ser un número entre 0 y ${puntajeMaximo}` }); continue; }
                try {
                    const registrada = await NotaModel.upsert(id, estudiante_id, { nota: notaNum, comentario });
                    resultados.push(registrada);
                } catch (err2) { errores.push({ estudiante_id, message: err2.message }); }
            }
            return { status: errores.length && !resultados.length ? 400 : 200, data: { success: resultados.length > 0, data: resultados, errors: errores.length ? errores : undefined, message: errores.length === 0 ? 'Notas registradas exitosamente' : `Se registraron ${resultados.length} de ${notas.length} notas` } };
        } catch (e) { return err(500, 'Error al registrar notas'); }
    },
    async publicar(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE');
        if (auth.error) return auth.error;
        try {
            const exists = await EvaluacionModel.findById(id);
            if (!exists) return notFound('Evaluación no encontrada');
            await EvaluacionModel.publicar(id);
            return ok(null, { message: 'Evaluación publicada exitosamente' });
        } catch (e) { return err(500, 'Error al publicar evaluación'); }
    },
};

// Time-window check for attendance (mirrors backend logic)
function checkAttendanceTimeWindow(asistencia, rol) {
    if (rol === 'SUPER_ADMIN') return null; // full access
    if (asistencia && asistencia.bloqueado && rol !== 'SUPER_ADMIN') return 'El registro est\u00e1 bloqueado y solo puede ser modificado por un Super Administrador';
    const now = new Date();
    let limitHours;
    if (rol === 'DOCENTE') limitHours = 24;
    else if (rol === 'DIRECTOR' || rol === 'COORDINADOR') limitHours = 168; // 7 days
    else if (rol === 'ADMIN') limitHours = 720; // 30 days
    else limitHours = 24;
    const refDate = asistencia ? new Date(asistencia.fecha_hora || asistencia.fecha + 'T00:00:00') : now;
    const diffMs = now - refDate;
    const diffHours = diffMs / (1000 * 60 * 60);
    if (diffHours > limitHours) return `El per\u00edodo de modificaci\u00f3n (${limitHours}h para ${rol}) ha expirado para este registro`;
    return null;
}

function checkAttendanceTimeWindowForCreate(data, rol) {
    if (rol === 'SUPER_ADMIN') return null;
    const now = new Date();
    let limitHours;
    if (rol === 'DOCENTE') limitHours = 24;
    else if (rol === 'DIRECTOR' || rol === 'COORDINADOR') limitHours = 168;
    else if (rol === 'ADMIN') limitHours = 720;
    else limitHours = 24;
    if (data.fecha) {
        const targetDate = new Date(data.fecha + 'T00:00:00');
        const diffMs = now - targetDate;
        const diffHours = diffMs / (1000 * 60 * 60);
        if (rol === 'DOCENTE' && diffHours < -1) return 'No puedes registrar asistencia para fechas futuras';
        if (diffHours > limitHours) return `Solo puedes registrar asistencia dentro de las \u00faltimas ${limitHours}h (${rol})`;
    }
    return null;
}

const asistenciaCtrl = {
    async getAll(query, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const { estudiante_id, curso_id, fecha_inicio, fecha_fin, fecha } = query;
        const asistencias = await AsistenciaModel.findAll({ estudiante_id, curso_id, fecha_desde: fecha || fecha_inicio, fecha_hasta: fecha || fecha_fin });
        return ok(asistencias || [], { count: (asistencias || []).length });
    },
    async getById(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const asistencia = await AsistenciaModel.findById(id);
        if (!asistencia) return notFound('Asistencia no encontrada');
        return ok(asistencia);
    },
    async create(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE');
        if (auth.error) return auth.error;
        try {
            const twError = checkAttendanceTimeWindowForCreate(body, auth.user.rol);
            if (twError) return forbidden(twError);
            const existing = await AsistenciaModel.findByEstudianteCursoFecha(body.estudiante_id, body.curso_id, body.fecha);
            if (existing) return badRequest('Ya existe un registro de asistencia para este estudiante en esta fecha');
            body.registrado_por = auth.user.id;
            body.fecha_hora = new Date().toISOString();
            body.bloqueado = body.bloqueado || 0;
            const id = await AsistenciaModel.create(body);
            const asistencia = await AsistenciaModel.findById(id);
            return created(asistencia, 'Asistencia registrada exitosamente');
        } catch (e) { return err(500, 'Error al registrar asistencia'); }
    },
    async update(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE');
        if (auth.error) return auth.error;
        try {
            const exists = await AsistenciaModel.findById(id);
            if (!exists) return notFound('Asistencia no encontrada');
            const twError = checkAttendanceTimeWindow(exists, auth.user.rol);
            if (twError) return forbidden(twError);
            const updated = await AsistenciaModel.update(id, body);
            if (!updated) return badRequest('No se pudo actualizar la asistencia');
            const asistencia = await AsistenciaModel.findById(id);
            return ok(asistencia, { message: 'Asistencia actualizada exitosamente' });
        } catch (e) { return err(500, 'Error al actualizar asistencia'); }
    },
    async delete(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE');
        if (auth.error) return auth.error;
        try {
            const exists = await AsistenciaModel.findById(id);
            if (!exists) return notFound('Asistencia no encontrada');
            const twError = checkAttendanceTimeWindow(exists, auth.user.rol);
            if (twError) return forbidden(twError);
            await AsistenciaModel.delete(id);
            return ok(null, { message: 'Asistencia eliminada exitosamente' });
        } catch (e) { return err(500, 'Error al eliminar asistencia'); }
    },
    async toggleBloqueo(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN');
        if (auth.error) return auth.error;
        try {
            const exists = await AsistenciaModel.findById(id);
            if (!exists) return notFound('Asistencia no encontrada');
            const updated = await AsistenciaModel.update(id, { bloqueado: body.bloqueado ? 1 : 0 });
            const asistencia = await AsistenciaModel.findById(id);
            return ok(asistencia, { message: body.bloqueado ? 'Registro bloqueado' : 'Registro desbloqueado' });
        } catch (e) { return err(500, 'Error al cambiar bloqueo de asistencia'); }
    },
    async getStats(query, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const stats = await AsistenciaModel.getStats();
        return ok(stats || { total: 0, presentes: 0, ausentes: 0, tardanzas: 0 });
    },
    async registerMassive(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE');
        if (auth.error) return auth.error;
        try {
            const { asistencias } = body;
            if (!Array.isArray(asistencias) || asistencias.length === 0) return badRequest('Debe proporcionar un array de asistencias');
            const results = [];
            for (const asistencia of asistencias) {
                try {
                    const twError = checkAttendanceTimeWindowForCreate(asistencia, auth.user.rol);
                    if (twError) { results.push({ estudiante_id: asistencia.estudiante_id, status: 'error', message: twError }); continue; }
                    const existing = await AsistenciaModel.findByEstudianteCursoFecha(asistencia.estudiante_id, asistencia.curso_id, asistencia.fecha);
                    if (existing) { results.push({ estudiante_id: asistencia.estudiante_id, status: 'skipped', message: 'Ya existe registro para esta fecha' }); continue; }
                    asistencia.registrado_por = auth.user.id;
                    asistencia.fecha_hora = new Date().toISOString();
                    await AsistenciaModel.create(asistencia);
                    results.push({ estudiante_id: asistencia.estudiante_id, status: 'created', message: 'Asistencia registrada' });
                } catch (error) { results.push({ estudiante_id: asistencia.estudiante_id, status: 'error', message: error.message }); }
            }
            return ok(results, { message: 'Registro masivo completado' });
        } catch (e) { return err(500, 'Error al registrar asistencias masivas'); }
    },
};

const pensionCtrl = {
    async getAll(query, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        try {
            const { estudiante_id, estado, mes_desde, mes_hasta, year } = query;
            const pensiones = await PensionModel.findAll({ estudiante_id, estado, mes_desde, mes_hasta, year });
            return ok(pensiones || [], { count: (pensiones || []).length });
        } catch (e) { return err(500, 'Error al obtener pensiones'); }
    },
    async getById(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const pension = await PensionModel.findById(id);
        if (!pension) return notFound('Pensión no encontrada');
        return ok(pension);
    },
    async create(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'FINANZAS');
        if (auth.error) return auth.error;
        try {
            const [estudianteRows] = await promisePool.query('SELECT id FROM estudiantes WHERE id = ? AND activo = 1', [body.estudiante_id]);
            if (estudianteRows.length === 0) return notFound('Estudiante no encontrado');
            const id = await PensionModel.create(body);
            const pension = await PensionModel.findById(id);
            return created(pension, 'Pensión creada exitosamente');
        } catch (e) {
            if (e.message === 'Estudiante no encontrado') return notFound(e.message);
            if (e.message === 'Ya existe una pensión para este estudiante en el mes especificado') return badRequest(e.message);
            return err(500, 'Error al crear pensión');
        }
    },
    async update(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'FINANZAS');
        if (auth.error) return auth.error;
        try {
            const exists = await PensionModel.findById(id);
            if (!exists) return notFound('Pensión no encontrada');
            const updated = await PensionModel.update(id, body);
            if (!updated) return badRequest('No se pudo actualizar la pensión');
            const pension = await PensionModel.findById(id);
            return ok(pension, { message: 'Pensión actualizada exitosamente' });
        } catch (e) { return err(500, 'Error al actualizar pensión'); }
    },
    async delete(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const exists = await PensionModel.findById(id);
            if (!exists) return notFound('Pensión no encontrada');
            await PensionModel.delete(id);
            return ok(null, { message: 'Pensión y sus cuotas eliminadas exitosamente' });
        } catch (e) { return err(500, 'Error al eliminar pensión'); }
    },
    async getCuotas(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        try {
            const pension = await PensionModel.findById(id);
            if (!pension) return notFound('Pensión no encontrada');
            const cuotas = await CuotaModel.findByPension(id);
            return ok(cuotas || [], { count: (cuotas || []).length });
        } catch (e) { return err(500, 'Error al obtener cuotas de la pensión'); }
    },
    async generarCuotas(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'FINANZAS');
        if (auth.error) return auth.error;
        try {
            const exists = await PensionModel.findById(id);
            if (!exists) return notFound('Pensión no encontrada');
            const cuotasGeneradas = await PensionModel.generarCuotas(id, body.numero_cuotas || 10);
            const cuotas = await CuotaModel.findByPension(id);
            return ok(cuotas || [], { message: `Cuotas generadas exitosamente: ${cuotasGeneradas}`, count: (cuotas || []).length });
        } catch (e) { return err(500, 'Error al generar cuotas'); }
    },
    async getEstadisticas(headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        try {
            const estadisticas = await PensionModel.getEstadisticas();
            return ok(estadisticas || { total: 0, pagadas: 0, pendientes: 0, vencidas: 0, monto_total: 0, monto_pagado: 0, monto_pendiente: 0 });
        } catch (e) { return err(500, 'Error al obtener estadísticas de pensiones'); }
    },
    async getResumen(query, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        try {
            const resumen = await promisePool.query(`SELECT COUNT(DISTINCT p.id) as total_pensiones, COUNT(DISTINCT p.estudiante_id) as total_estudiantes, SUM(p.monto) as monto_total, SUM(CASE WHEN p.estado = 'PAGADA' THEN p.monto ELSE 0 END) as monto_pagado, SUM(CASE WHEN p.estado = 'PENDIENTE' THEN p.monto ELSE 0 END) as monto_pendiente, SUM(CASE WHEN p.estado = 'VENCIDA' THEN p.monto ELSE 0 END) as monto_vencido, YEAR(p.mes) as año, MONTH(p.mes) as mes, DATE_FORMAT(p.mes, '%Y-%m') as periodo FROM pensiones p WHERE YEAR(p.mes) = ? GROUP BY YEAR(p.mes), MONTH(p.mes) ORDER BY p.mes DESC`, [query.year || new Date().getFullYear()]);
            return ok(resumen[0] || []);
        } catch (e) { return err(500, 'Error al obtener resumen de pensiones'); }
    },
};

const pagoCtrl = {
    async getAll(query, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        try {
            const { estudiante_id, pension_id, estado, fecha_desde, fecha_hasta, limit, sortBy, sortOrder } = query;
            const filters = {};
            if (estudiante_id) filters.estudiante_id = estudiante_id;
            if (estado) filters.estado = estado;
            if (fecha_desde) filters.fecha_desde = fecha_desde;
            if (fecha_hasta) filters.fecha_hasta = fecha_hasta;
            if (limit) filters.limit = limit;
            if (sortBy) filters.sortBy = sortBy;
            if (sortOrder) filters.sortOrder = sortOrder;
            const pagos = await PagoModel.findAll(filters);
            return ok(pagos || [], { count: (pagos || []).length });
        } catch (e) { return err(500, 'Error al obtener pagos'); }
    },
    async getById(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const pago = await PagoModel.findById(id);
        if (!pago) return notFound('Pago no encontrado');
        return ok(pago);
    },
    async create(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'FINANZAS', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const id = await PagoModel.create(body);
            const pago = await PagoModel.findById(id);
            return created(pago, 'Pago registrado exitosamente');
        } catch (e) {
            const knownErrors = ['El estudiante es requerido', 'El monto debe ser mayor a 0', 'La cuota indicada no existe', 'Esta cuota ya se encuentra pagada en su totalidad'];
            if (knownErrors.includes(e.message)) return badRequest(e.message);
            return err(500, 'Error al registrar pago');
        }
    },
    async update(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'FINANZAS');
        if (auth.error) return auth.error;
        try {
            const exists = await PagoModel.findById(id);
            if (!exists) return notFound('Pago no encontrado');
            const updated = await PagoModel.update(id, body);
            if (!updated) return badRequest('No se pudo actualizar el pago');
            const pago = await PagoModel.findById(id);
            return ok(pago, { message: 'Pago actualizado exitosamente' });
        } catch (e) { return err(500, 'Error al actualizar pago'); }
    },
    async delete(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const exists = await PagoModel.findById(id);
            if (!exists) return notFound('Pago no encontrado');
            await PagoModel.delete(id);
            return ok(null, { message: 'Pago eliminado exitosamente' });
        } catch (e) { return err(500, 'Error al eliminar pago'); }
    },
    async getStats(query, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const { fecha_inicio, fecha_fin } = query;
        const filters = {};
        if (fecha_inicio) filters.fecha_inicio = fecha_inicio;
        if (fecha_fin) filters.fecha_fin = fecha_fin;
        const stats = await PagoModel.getStats(filters);
        return ok(stats || { total: 0, completados: 0, pendientes: 0, cancelados: 0, total_monto: 0, total_pagado: 0, total_pendiente: 0 });
    },
};

const fichaMedicaCtrl = {
    async getByEstudiante(estudianteId, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        try {
            const estudiante = await EstudianteModel.findById(estudianteId);
            if (!estudiante) return notFound('Estudiante no encontrado');
            const ficha = await FichaMedicaModel.findByEstudianteId(estudianteId);
            return ok(ficha || null);
        } catch (e) { return err(500, 'Error al obtener la ficha médica'); }
    },
    async upsert(estudianteId, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const estudiante = await EstudianteModel.findById(estudianteId);
            if (!estudiante) return notFound('Estudiante no encontrado');
            const ficha = await FichaMedicaModel.upsert(estudianteId, body);
            return ok(ficha, { message: 'Ficha médica guardada exitosamente' });
        } catch (e) { return err(500, 'Error al guardar la ficha médica'); }
    },
    async delete(estudianteId, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            await FichaMedicaModel.delete(estudianteId);
            return ok(null, { message: 'Ficha médica eliminada exitosamente' });
        } catch (e) { return err(500, 'Error al eliminar la ficha médica'); }
    },
};

const horarioCtrl = {
    async getByEstudiante(estudianteId, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        try {
            const estudiante = await EstudianteModel.findById(estudianteId);
            if (!estudiante) return notFound('Estudiante no encontrado');
            const horarios = await HorarioModel.findByEstudianteId(estudianteId);
            return ok(horarios || []);
        } catch (e) { return err(500, 'Error al obtener los horarios'); }
    },
    async create(estudianteId, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const estudiante = await EstudianteModel.findById(estudianteId);
            if (!estudiante) return notFound('Estudiante no encontrado');
            if (!body.dia_semana || !body.hora_inicio || !body.hora_fin) return badRequest('Dia, hora de inicio y hora de fin son requeridos');
            const id = await HorarioModel.create({ ...body, estudiante_id: estudianteId });
            const horario = await HorarioModel.findById(id);
            return created(horario, 'Horario creado exitosamente');
        } catch (e) { return err(500, 'Error al crear el horario'); }
    },
    async update(horarioId, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const exists = await HorarioModel.findById(horarioId);
            if (!exists) return notFound('Horario no encontrado');
            const updated = await HorarioModel.update(horarioId, body);
            if (!updated) return badRequest('No se pudo actualizar el horario');
            const horario = await HorarioModel.findById(horarioId);
            return ok(horario, { message: 'Horario actualizado exitosamente' });
        } catch (e) { return err(500, 'Error al actualizar el horario'); }
    },
    async delete(horarioId, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR');
        if (auth.error) return auth.error;
        try {
            const exists = await HorarioModel.findById(horarioId);
            if (!exists) return notFound('Horario no encontrado');
            await HorarioModel.delete(horarioId);
            return ok(null, { message: 'Horario eliminado exitosamente' });
        } catch (e) { return err(500, 'Error al eliminar el horario'); }
    },
};

const ROLES_VALIDOS = ['SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE', 'SECRETARIA', 'ESTUDIANTE', 'PADRE'];

const usuarioCtrl = {
    async getAll(query, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN');
        if (auth.error) return auth.error;
        try {
            const { search, rol, page = 1, limit = 20 } = query;
            const result = await UsuarioModel.findAll({ search, rol, page, limit });
            return ok(result.data || [], { pagination: result.pagination || { page: 1, limit: 20, total: 0, pages: 0 } });
        } catch (e) { return err(500, 'Error al obtener usuarios'); }
    },
    async getById(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN');
        if (auth.error) return auth.error;
        const usuario = await UsuarioModel.findByIdAny(id);
        if (!usuario) return notFound('Usuario no encontrado');
        return ok(usuario);
    },
    async create(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN');
        if (auth.error) return auth.error;
        try {
            const { username, email, password, nombres, apellidos, rol } = body;
            if (rol && !ROLES_VALIDOS.includes(rol)) return badRequest('Rol inválido');
            const existingUser = await UsuarioModel.findByUsername(username);
            if (existingUser) return badRequest('El nombre de usuario ya está en uso');
            const existingEmail = await UsuarioModel.findByEmail(email);
            if (existingEmail) return badRequest('El email ya está registrado');
            const id = await UsuarioModel.create({ username, email, password, nombres, apellidos, rol });
            const usuario = await UsuarioModel.findByIdAny(id);
            return created(usuario, 'Usuario creado exitosamente');
        } catch (e) { return err(500, 'Error al crear el usuario'); }
    },
    async update(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN');
        if (auth.error) return auth.error;
        try {
            const { email, nombres, apellidos, rol, password } = body;
            const usuario = await UsuarioModel.findByIdAny(id);
            if (!usuario) return notFound('Usuario no encontrado');
            if (rol && !ROLES_VALIDOS.includes(rol)) return badRequest('Rol inválido');
            if (email && email !== usuario.email) {
                const existingEmail = await UsuarioModel.findByEmail(email);
                if (existingEmail) return badRequest('El email ya está registrado');
            }
            if (password && password.length < 6) return badRequest('La contraseña debe tener al menos 6 caracteres');
            const updated = await UsuarioModel.update(id, { email, nombres, apellidos, rol, password });
            return ok(updated, { message: 'Usuario actualizado exitosamente' });
        } catch (e) { return err(500, 'Error al actualizar el usuario'); }
    },
    async setActivo(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN');
        if (auth.error) return auth.error;
        try {
            const { activo } = body;
            if (auth.user.id === Number(id) && activo === false) return badRequest('No puedes desactivar tu propia cuenta');
            const usuario = await UsuarioModel.findByIdAny(id);
            if (!usuario) return notFound('Usuario no encontrado');
            const updated = await UsuarioModel.setActivo(id, activo);
            return ok(updated, { message: activo ? 'Usuario activado' : 'Usuario desactivado' });
        } catch (e) { return err(500, 'Error al actualizar el estado del usuario'); }
    },
};

// ==================== SUCURSAL CONTROLLER ====================
const sucursalCtrl = {
    async getAll(query, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const sucursales = await SucursalModel.findAll();
        return ok(sucursales || [], { count: (sucursales || []).length });
    },
    async getById(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const sucursal = await SucursalModel.findById(id);
        if (!sucursal) return notFound('Sucursal no encontrada');
        return ok(sucursal);
    },
    async create(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const id = await SucursalModel.create(body);
            const sucursal = await SucursalModel.findById(id);
            return created(sucursal, 'Sucursal creada exitosamente');
        } catch (e) { return err(500, 'Error al crear sucursal'); }
    },
    async update(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const exists = await SucursalModel.findById(id);
            if (!exists) return notFound('Sucursal no encontrada');
            await SucursalModel.update(id, body);
            const sucursal = await SucursalModel.findById(id);
            return ok(sucursal, { message: 'Sucursal actualizada exitosamente' });
        } catch (e) { return err(500, 'Error al actualizar sucursal'); }
    },
    async delete(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN');
        if (auth.error) return auth.error;
        try {
            const exists = await SucursalModel.findById(id);
            if (!exists) return notFound('Sucursal no encontrada');
            await SucursalModel.delete(id);
            return ok(null, { message: 'Sucursal desactivada exitosamente' });
        } catch (e) { return err(500, 'Error al eliminar sucursal'); }
    },
    async getStats(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR');
        if (auth.error) return auth.error;
        const stats = await SucursalModel.getStats(id);
        return ok(stats || { estudiantes: 0, docentes: 0, cursos: 0 });
    },
};

// ==================== HORARIO GENERAL CONTROLLER ====================
const horarioGeneralCtrl = {
    async getAll(query, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const horarios = await HorarioGeneralModel.findAll(query);
        return ok(horarios || [], { count: (horarios || []).length });
    },
    async getById(id, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const horario = await HorarioGeneralModel.findById(id);
        if (!horario) return notFound('Horario no encontrado');
        return ok(horario);
    },
    async getByDocente(docenteId, headers) {
        const auth = requireAuth(headers);
        if (auth.error) return auth.error;
        const horarios = await HorarioGeneralModel.getByDocente(docenteId);
        return ok(horarios || [], { count: (horarios || []).length });
    },
    async create(body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR');
        if (auth.error) return auth.error;
        try {
            const id = await HorarioGeneralModel.create(body);
            const horario = await HorarioGeneralModel.findById(id);
            return created(horario, 'Horario creado exitosamente');
        } catch (e) { return err(500, 'Error al crear horario'); }
    },
    async update(id, body, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR');
        if (auth.error) return auth.error;
        try {
            const exists = await HorarioGeneralModel.findById(id);
            if (!exists) return notFound('Horario no encontrado');
            await HorarioGeneralModel.update(id, body);
            const horario = await HorarioGeneralModel.findById(id);
            return ok(horario, { message: 'Horario actualizado exitosamente' });
        } catch (e) { return err(500, 'Error al actualizar horario'); }
    },
    async delete(id, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const exists = await HorarioGeneralModel.findById(id);
            if (!exists) return notFound('Horario no encontrado');
            await HorarioGeneralModel.delete(id);
            return ok(null, { message: 'Horario eliminado exitosamente' });
        } catch (e) { return err(500, 'Error al eliminar horario'); }
    },
};

// ==================== REPORTE CONTROLLER ====================
const reporteCtrl = {
    async getFinanciero(query, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const { sucursal_id, fecha_inicio, fecha_fin } = query;
            const [penRows] = await safe(promisePool.query('SELECT COUNT(*) as total_pensiones, COALESCE(SUM(monto),0) as total_monto FROM pensiones WHERE 1=1' + (sucursal_id ? ' AND estudiante_id IN (SELECT id FROM estudiantes WHERE sucursal_id = ?)' : ''), sucursal_id ? [sucursal_id] : []), [[{ total_pensiones: 0, total_monto: 0 }]]);
            const [pagoRows] = await safe(promisePool.query('SELECT COUNT(*) as total_pagos, COALESCE(SUM(monto),0) as total_pagado FROM pagos WHERE estado IN ("COMPLETADO","COMPLETED")' + (sucursal_id ? ' AND estudiante_id IN (SELECT id FROM estudiantes WHERE sucursal_id = ?)' : ''), sucursal_id ? [sucursal_id] : []), [[{ total_pagos: 0, total_pagado: 0 }]]);
            const [estRows] = await safe(promisePool.query('SELECT e.id, e.codigo, (e.apellidos || " " || e.nombres) as nombre, g.nombre as grado, (SELECT COALESCE(SUM(monto),0) FROM pensiones pen WHERE pen.estudiante_id = e.id) as pension_total, (SELECT COALESCE(SUM(monto),0) FROM pagos pa WHERE pa.estudiante_id = e.id AND pa.estado IN ("COMPLETADO","COMPLETED")) as pagado_total FROM estudiantes e LEFT JOIN grados g ON e.grado_id = g.id WHERE e.activo = 1' + (sucursal_id ? ' AND e.sucursal_id = ?' : '') + ' ORDER BY e.apellidos, e.nombres', sucursal_id ? [sucursal_id] : []), [[]]);
            const [sucRows] = await safe(promisePool.query('SELECT sc.id, sc.nombre, sc.zona, (SELECT COUNT(*) FROM estudiantes e WHERE e.sucursal_id = sc.id AND e.activo = 1) as estudiantes, (SELECT COALESCE(SUM(pen.monto),0) FROM pensiones pen INNER JOIN estudiantes e ON pen.estudiante_id = e.id WHERE e.sucursal_id = sc.id AND e.activo = 1) as pension_total, (SELECT COALESCE(SUM(pa.monto),0) FROM pagos pa INNER JOIN estudiantes e ON pa.estudiante_id = e.id WHERE e.sucursal_id = sc.id AND e.activo = 1 AND pa.estado IN ("COMPLETADO","COMPLETED")) as pagado_total FROM sucursales sc ORDER BY sc.nombre', []), [[]]);
            const penData = (penRows && penRows[0]) || { total_pensiones: 0, total_monto: 0 };
            const pagoData = (pagoRows && pagoRows[0]) || { total_pagos: 0, total_pagado: 0 };
            return ok({
                resumen: { total_pensiones: penData.total_pensiones || 0, monto_pensiones: Number(penData.total_monto || 0), total_pagos: pagoData.total_pagos || 0, monto_pagado: Number(pagoData.total_pagado || 0), saldo_pendiente: Number((penData.total_monto || 0) - (pagoData.total_pagado || 0)) },
                por_estudiante: estRows || [],
                por_sucursal: sucRows || [],
            });
        } catch (e) { return err(500, 'Error al generar reporte financiero'); }
    },
    async getAsistencia(query, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const { sucursal_id, fecha_inicio, fecha_fin, grado_id } = query;
            let whereClause = 'WHERE 1=1'; const params = [];
            if (sucursal_id) { whereClause += ' AND e.sucursal_id = ?'; params.push(sucursal_id); }
            if (grado_id) { whereClause += ' AND e.grado_id = ?'; params.push(grado_id); }
            if (fecha_inicio) { whereClause += ' AND a.fecha >= ?'; params.push(fecha_inicio); }
            if (fecha_fin) { whereClause += ' AND a.fecha <= ?'; params.push(fecha_fin); }
            const [summaryRows] = await safe(promisePool.query(`SELECT COUNT(*) as total_registros, COALESCE(SUM(CASE WHEN a.tipo = "P" THEN 1 ELSE 0 END),0) as presentes, COALESCE(SUM(CASE WHEN a.tipo = "FI" THEN 1 ELSE 0 END),0) as ausentes, COALESCE(SUM(CASE WHEN a.tipo = "T" THEN 1 ELSE 0 END),0) as tardanzas, COALESCE(SUM(CASE WHEN a.tipo = "FJ" THEN 1 ELSE 0 END),0) as justificadas FROM asistencias a INNER JOIN estudiantes e ON a.estudiante_id = e.id ${whereClause}`, params), [[{ total_registros: 0, presentes: 0, ausentes: 0, tardanzas: 0, justificadas: 0 }]]);
            const [estRows] = await safe(promisePool.query(`SELECT e.id, e.codigo, (e.apellidos || " " || e.nombres) as nombre, g.nombre as grado, COUNT(*) as total, COALESCE(SUM(CASE WHEN a.tipo = "P" THEN 1 ELSE 0 END),0) as presentes, COALESCE(SUM(CASE WHEN a.tipo = "FI" THEN 1 ELSE 0 END),0) as ausentes, COALESCE(SUM(CASE WHEN a.tipo = "T" THEN 1 ELSE 0 END),0) as tardanzas, COALESCE(SUM(CASE WHEN a.tipo = "FJ" THEN 1 ELSE 0 END),0) as justificadas FROM asistencias a INNER JOIN estudiantes e ON a.estudiante_id = e.id LEFT JOIN grados g ON e.grado_id = g.id ${whereClause} GROUP BY e.id, e.codigo, e.apellidos, e.nombres, g.nombre ORDER BY e.apellidos, e.nombres`, params), [[]]);
            const [gradoRows] = await safe(promisePool.query(`SELECT g.id, g.nombre, COUNT(*) as total, COALESCE(SUM(CASE WHEN a.tipo = "P" THEN 1 ELSE 0 END),0) as presentes, COALESCE(SUM(CASE WHEN a.tipo = "FI" THEN 1 ELSE 0 END),0) as ausentes FROM asistencias a INNER JOIN estudiantes e ON a.estudiante_id = e.id INNER JOIN grados g ON e.grado_id = g.id ${whereClause} GROUP BY g.id, g.nombre ORDER BY g.nombre`, params), [[]]);
            const summaryData = (summaryRows && summaryRows[0]) || { total_registros: 0, presentes: 0, ausentes: 0, tardanzas: 0, justificadas: 0 };
            return ok({ resumen: summaryData, por_estudiante: estRows || [], por_grado: gradoRows || [] });
        } catch (e) { return err(500, 'Error al generar reporte de asistencia'); }
    },
    async getPlanilla(query, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN');
        if (auth.error) return auth.error;
        try {
            const { mes, anio, sucursal_id, grado_id } = query;
            const m = parseInt(mes) || new Date().getMonth() + 1;
            const a = parseInt(anio) || new Date().getFullYear();
            const daysInMonth = new Date(a, m, 0).getDate();
            let estWhere = 'WHERE e.activo = 1'; const estParams = [];
            if (sucursal_id) { estWhere += ' AND e.sucursal_id = ?'; estParams.push(sucursal_id); }
            if (grado_id) { estWhere += ' AND e.grado_id = ?'; estParams.push(grado_id); }
            const [estRows] = await safe(promisePool.query(`SELECT e.id, e.codigo, e.apellidos, e.nombres, g.nombre as grado, s.letra as seccion FROM estudiantes e LEFT JOIN grados g ON e.grado_id = g.id LEFT JOIN secciones s ON e.seccion_id = s.id ${estWhere} ORDER BY e.apellidos, e.nombres`, estParams), [[]]);
            const asisParams = [];
            let asisWhere = 'WHERE 1=1';
            if (sucursal_id) { asisWhere += ' AND e.sucursal_id = ?'; asisParams.push(sucursal_id); }
            if (grado_id) { asisWhere += ' AND e.grado_id = ?'; asisParams.push(grado_id); }
            asisWhere += ' AND MONTH(a.fecha) = ? AND YEAR(a.fecha) = ?';
            asisParams.push(m, a);
            const [asisRows] = await safe(promisePool.query(`SELECT a.estudiante_id, a.fecha, a.tipo FROM asistencias a INNER JOIN estudiantes e ON a.estudiante_id = e.id ${asisWhere}`, asisParams), [[]]);
            const asistenciaMap = {};
            (asisRows || []).forEach((aRow) => { const day = new Date(aRow.fecha).getDate(); if (!asistenciaMap[aRow.estudiante_id]) asistenciaMap[aRow.estudiante_id] = {}; asistenciaMap[aRow.estudiante_id][day] = aRow.tipo; });
            const dayHeaders = []; const weekends = [];
            for (let d = 1; d <= daysInMonth; d++) { const dateObj = new Date(a, m - 1, d); const dayOfWeek = dateObj.getDay(); dayHeaders.push({ day: d, dayOfWeek, isWeekend: dayOfWeek === 0 || dayOfWeek === 6 }); if (dayOfWeek === 0 || dayOfWeek === 6) weekends.push(d); }
            const estudiantesGrid = (estRows || []).map((est) => {
                const days = []; let presente = 0, ausente = 0, tardanza = 0, justificada = 0, totalClases = 0;
                for (let d = 1; d <= daysInMonth; d++) {
                    const dh = dayHeaders[d - 1];
                    if (dh.isWeekend) { days.push('X'); }
                    else { const tipo = asistenciaMap[est.id] && asistenciaMap[est.id][d] ? asistenciaMap[est.id][d] : ''; days.push(tipo); if (tipo) { totalClases++; if (tipo === 'P') presente++; else if (tipo === 'FI') ausente++; else if (tipo === 'T') tardanza++; else if (tipo === 'FJ') justificada++; } }
                }
                return { ...est, dias: days, totales: { presente, ausente, tardanza, justificada, total_clases: totalClases } };
            });
            return ok({ mes: m, anio: a, dias_en_mes: daysInMonth, dias: dayHeaders, fines_de_semana: weekends, estudiantes: estudiantesGrid, escuela: { nombre: 'NEW DIRECTION ACADEMY', mes_nombre: ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'][m-1] } });
        } catch (e) { return err(500, 'Error al generar planilla de asistencia'); }
    },
};

// ==================== TUTOR CONTROLLER ====================
const tutorCtrl = {
    async getAll(query, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const { search } = query;
            const tutores = await EstudianteModel.searchTutores(search);
            return ok(tutores || [], { count: (tutores || []).length });
        } catch (e) { return err(500, 'Error al buscar tutores'); }
    },
    async search(query, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const { q } = query;
            if (!q || q.length < 2) return badRequest('Debe proporcionar al menos 2 caracteres de b\u00fasqueda');
            const tutores = await EstudianteModel.searchTutores(q);
            return ok(tutores || [], { count: (tutores || []).length });
        } catch (e) { return err(500, 'Error al buscar tutores'); }
    },
    async getByCedula(documento, headers) {
        const auth = requireRoles(headers, 'SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'SECRETARIA');
        if (auth.error) return auth.error;
        try {
            const estudiantes = await EstudianteModel.findByEncargadoDocumento(documento);
            if (!estudiantes || estudiantes.length === 0) return notFound('No se encontraron estudiantes asociados a este tutor');
            const tutor = {
                nombre: estudiantes[0].encargado_nombre,
                apellidos: estudiantes[0].encargado_apellidos,
                parentesco: estudiantes[0].encargado_parentesco,
                telefono: estudiantes[0].encargado_telefono,
                email: estudiantes[0].encargado_email,
                documento_tipo: estudiantes[0].encargado_documento_tipo,
                documento_numero: estudiantes[0].encargado_documento_numero,
            };
            const qr_cards = estudiantes.map((est) => ({
                estudiante_id: est.id,
                codigo: est.codigo,
                nombres: est.nombres,
                apellidos: est.apellidos,
                grado: est.grado_nombre,
                seccion: est.seccion_nombre,
                sucursal: est.sucursal_nombre,
                numero_documento: est.numero_documento,
                qr_payload: JSON.stringify({ type: 'NDA_STUDENT_CARD', id: est.id, codigo: est.codigo, cedula: est.numero_documento, nombre: `${est.apellidos} ${est.nombres}`, grado: est.grado_nombre, sucursal: est.sucursal_nombre }),
            }));
            return ok({ tutor, estudiantes: qr_cards });
        } catch (e) { return err(500, 'Error al obtener tutor por c\u00e9dula'); }
    },
};

/* ================================================================== */
/* ROUTER — mapea método+path a controlador                            */
/* ================================================================== */

function parsePath(pathname) {
    // pathname llega como "/api/auth/login" → normalizamos a "auth/login"
    let p = pathname.replace(/^\/api\//, '').replace(/^\//, '');
    return p.replace(/\/$/, '');
}

export async function handleRequest(method, pathname, { body = {}, query = {}, headers = {} }) {
    await ensureReady();
    const path = parsePath(pathname);
    const segments = path.split('/').filter(Boolean);
    const resource = segments[0] || '';
    const m = method.toUpperCase();

    try {
        switch (resource) {
            case 'auth': {
                const sub = segments[1] || '';
                if (sub === 'login' && m === 'POST') return await authCtrl.login(body);
                if (sub === 'me' && m === 'GET') return await authCtrl.me(headers);
                if (sub === 'register' && m === 'POST') return await authCtrl.register(body, headers);
                if (sub === 'change-password' && m === 'POST') return await authCtrl.changePassword(body, headers);
                if (sub === 'profile' && m === 'PUT') return await authCtrl.updateProfile(body, headers);
                if (sub === 'logout' && m === 'POST') return await authCtrl.logout();
                return notFound('Ruta no encontrada');
            }
            case 'dashboard': {
                const sub = segments[1] || '';
                if (sub === 'general' && m === 'GET') return await dashboardCtrl.general(headers);
                if (sub === 'academic' && m === 'GET') return await dashboardCtrl.academic(headers);
                if (sub === 'financial' && m === 'GET') return await dashboardCtrl.financial(headers);
                return notFound('Ruta no encontrada');
            }
            case 'estudiantes': {
                const idOrSub = segments[1];
                if (!idOrSub) {
                    if (m === 'GET') return await estudianteCtrl.getAll(query, headers);
                    if (m === 'POST') return await estudianteCtrl.create(body, headers);
                    return notFound('Ruta no encontrada');
                }
                if (idOrSub === 'stats' && m === 'GET') return await estudianteCtrl.getStats(headers);
                if (idOrSub === 'siguiente-codigo' && m === 'GET') return await estudianteCtrl.getSiguienteCodigo(headers);
                const id = parseInt(idOrSub, 10);
                const sub2 = segments[2];
                if (sub2 === 'expediente' && m === 'GET') return await estudianteCtrl.getExpediente(id, headers);
                if (sub2 === 'foto' && m === 'PUT') return await estudianteCtrl.uploadFoto(id, body, headers);
                if (sub2 === 'encargado-foto' && m === 'PUT') return await estudianteCtrl.uploadEncargadoFoto(id, body, headers);
                if (m === 'GET') return await estudianteCtrl.getById(id, headers);
                if (m === 'PUT') return await estudianteCtrl.update(id, body, headers);
                if (m === 'DELETE') return await estudianteCtrl.delete(id, headers);
                return notFound('Ruta no encontrada');
            }
            case 'docentes': {
                const idOrSub = segments[1];
                if (!idOrSub) {
                    if (m === 'GET') return await docenteCtrl.getAll(query, headers);
                    if (m === 'POST') return await docenteCtrl.create(body, headers);
                    return notFound('Ruta no encontrada');
                }
                if (idOrSub === 'stats' && m === 'GET') return await docenteCtrl.getStats(headers);
                if (idOrSub === 'siguiente-codigo' && m === 'GET') return await docenteCtrl.getSiguienteCodigo(headers);
                const id = parseInt(idOrSub, 10);
                const sub2 = segments[2];
                if (sub2 === 'cursos' && m === 'GET') return await docenteCtrl.getCursos(id, headers);
                if (sub2 === 'foto' && m === 'PUT') return await docenteCtrl.uploadFoto(id, body, headers);
                if (sub2 === 'perfil' && m === 'GET') return await docenteCtrl.getProfile(id, headers);
                if (sub2 === 'asistencias' && m === 'GET') return await docenteCtrl.getAsistencias(id, headers);
                if (m === 'GET') return await docenteCtrl.getById(id, headers);
                if (m === 'PUT') return await docenteCtrl.update(id, body, headers);
                if (m === 'DELETE') return await docenteCtrl.delete(id, headers);
                return notFound('Ruta no encontrada');
            }
            case 'cursos': {
                const idOrSub = segments[1];
                if (!idOrSub) {
                    if (m === 'GET') return await cursoCtrl.getAll(query, headers);
                    if (m === 'POST') return await cursoCtrl.create(body, headers);
                    return notFound('Ruta no encontrada');
                }
                const id = parseInt(idOrSub, 10);
                const sub2 = segments[2];
                if (sub2 === 'estudiantes' && m === 'GET') return await cursoCtrl.getEstudiantes(id, headers);
                if (m === 'GET') return await cursoCtrl.getById(id, headers);
                if (m === 'PUT') return await cursoCtrl.update(id, body, headers);
                if (m === 'DELETE') return await cursoCtrl.delete(id, headers);
                return notFound('Ruta no encontrada');
            }
            case 'evaluaciones': {
                const idOrSub = segments[1];
                if (!idOrSub) {
                    if (m === 'GET') return await evaluacionCtrl.getAll(query, headers);
                    if (m === 'POST') return await evaluacionCtrl.create(body, headers);
                    return notFound('Ruta no encontrada');
                }
                if (idOrSub === 'notas' && m === 'GET') return await evaluacionCtrl.getNotasByEstudiante(query, headers);
                const id = parseInt(idOrSub, 10);
                const sub2 = segments[2];
                if (sub2 === 'notas' && m === 'GET') return await evaluacionCtrl.getNotas(id, headers);
                if (sub2 === 'notas' && m === 'POST') return await evaluacionCtrl.registrarNotas(id, body, headers);
                if (sub2 === 'publicar' && m === 'POST') return await evaluacionCtrl.publicar(id, headers);
                if (m === 'GET') return await evaluacionCtrl.getById(id, headers);
                if (m === 'PUT') return await evaluacionCtrl.update(id, body, headers);
                if (m === 'DELETE') return await evaluacionCtrl.delete(id, headers);
                return notFound('Ruta no encontrada');
            }
            case 'asistencias': {
                const idOrSub = segments[1];
                if (!idOrSub) {
                    if (m === 'GET') return await asistenciaCtrl.getAll(query, headers);
                    if (m === 'POST') return await asistenciaCtrl.create(body, headers);
                    return notFound('Ruta no encontrada');
                }
                if (idOrSub === 'stats' && m === 'GET') return await asistenciaCtrl.getStats(query, headers);
                if (idOrSub === 'masivo' && m === 'POST') return await asistenciaCtrl.registerMassive(body, headers);
                const id = parseInt(idOrSub, 10);
                const sub2 = segments[2];
                if (sub2 === 'bloqueo' && m === 'PUT') return await asistenciaCtrl.toggleBloqueo(id, body, headers);
                if (m === 'GET') return await asistenciaCtrl.getById(id, headers);
                if (m === 'PUT') return await asistenciaCtrl.update(id, body, headers);
                if (m === 'DELETE') return await asistenciaCtrl.delete(id, headers);
                return notFound('Ruta no encontrada');
            }
            case 'pensiones': {
                const idOrSub = segments[1];
                if (!idOrSub) {
                    if (m === 'GET') return await pensionCtrl.getAll(query, headers);
                    if (m === 'POST') return await pensionCtrl.create(body, headers);
                    return notFound('Ruta no encontrada');
                }
                if (idOrSub === 'estadisticas' && m === 'GET') return await pensionCtrl.getEstadisticas(headers);
                if (idOrSub === 'resumen' && m === 'GET') return await pensionCtrl.getResumen(query, headers);
                const id = parseInt(idOrSub, 10);
                const sub2 = segments[2];
                if (sub2 === 'cuotas' && m === 'GET') return await pensionCtrl.getCuotas(id, headers);
                if (sub2 === 'generar-cuotas' && m === 'POST') return await pensionCtrl.generarCuotas(id, body, headers);
                if (m === 'GET') return await pensionCtrl.getById(id, headers);
                if (m === 'PUT') return await pensionCtrl.update(id, body, headers);
                if (m === 'DELETE') return await pensionCtrl.delete(id, headers);
                return notFound('Ruta no encontrada');
            }
            case 'pagos': {
                const idOrSub = segments[1];
                if (!idOrSub) {
                    if (m === 'GET') return await pagoCtrl.getAll(query, headers);
                    if (m === 'POST') return await pagoCtrl.create(body, headers);
                    return notFound('Ruta no encontrada');
                }
                if (idOrSub === 'stats' && m === 'GET') return await pagoCtrl.getStats(query, headers);
                const id = parseInt(idOrSub, 10);
                if (m === 'GET') return await pagoCtrl.getById(id, headers);
                if (m === 'PUT') return await pagoCtrl.update(id, body, headers);
                if (m === 'DELETE') return await pagoCtrl.delete(id, headers);
                return notFound('Ruta no encontrada');
            }
            case 'horarios': {
                const estudianteId = segments[1];
                if (!estudianteId) return notFound('Ruta no encontrada');
                const estId = parseInt(estudianteId, 10);
                const sub2 = segments[2];
                if (!sub2) {
                    if (m === 'GET') return await horarioCtrl.getByEstudiante(estId, headers);
                    if (m === 'POST') return await horarioCtrl.create(estId, body, headers);
                    return notFound('Ruta no encontrada');
                }
                const horarioId = parseInt(sub2, 10);
                if (m === 'PUT') return await horarioCtrl.update(horarioId, body, headers);
                if (m === 'DELETE') return await horarioCtrl.delete(horarioId, headers);
                return notFound('Ruta no encontrada');
            }
            case 'fichas-medicas': {
                const estudianteId = segments[1];
                if (!estudianteId) return notFound('Ruta no encontrada');
                const id = parseInt(estudianteId, 10);
                if (m === 'GET') return await fichaMedicaCtrl.getByEstudiante(id, headers);
                if (m === 'PUT') return await fichaMedicaCtrl.upsert(id, body, headers);
                if (m === 'DELETE') return await fichaMedicaCtrl.delete(id, headers);
                return notFound('Ruta no encontrada');
            }
            case 'usuarios': {
                const idOrSub = segments[1];
                if (!idOrSub) {
                    if (m === 'GET') return await usuarioCtrl.getAll(query, headers);
                    if (m === 'POST') return await usuarioCtrl.create(body, headers);
                    return notFound('Ruta no encontrada');
                }
                const id = parseInt(idOrSub, 10);
                const sub2 = segments[2];
                if (sub2 === 'estado' && m === 'PATCH') return await usuarioCtrl.setActivo(id, body, headers);
                if (m === 'GET') return await usuarioCtrl.getById(id, headers);
                if (m === 'PUT') return await usuarioCtrl.update(id, body, headers);
                return notFound('Ruta no encontrada');
            }
            case 'sucursales': {
                const idOrSub = segments[1];
                if (!idOrSub) {
                    if (m === 'GET') return await sucursalCtrl.getAll(query, headers);
                    if (m === 'POST') return await sucursalCtrl.create(body, headers);
                    return notFound('Ruta no encontrada');
                }
                const sucId = parseInt(idOrSub, 10);
                const sucSub2 = segments[2];
                if (sucSub2 === 'stats' && m === 'GET') return await sucursalCtrl.getStats(sucId, headers);
                if (m === 'GET') return await sucursalCtrl.getById(sucId, headers);
                if (m === 'PUT') return await sucursalCtrl.update(sucId, body, headers);
                if (m === 'DELETE') return await sucursalCtrl.delete(sucId, headers);
                return notFound('Ruta no encontrada');
            }
            case 'horarios-generales': {
                const idOrSub = segments[1];
                if (!idOrSub) {
                    if (m === 'GET') return await horarioGeneralCtrl.getAll(query, headers);
                    if (m === 'POST') return await horarioGeneralCtrl.create(body, headers);
                    return notFound('Ruta no encontrada');
                }
                if (idOrSub === 'docente' && m === 'GET') {
                    const docenteId = parseInt(segments[2], 10);
                    return await horarioGeneralCtrl.getByDocente(docenteId, headers);
                }
                const hgId = parseInt(idOrSub, 10);
                if (m === 'GET') return await horarioGeneralCtrl.getById(hgId, headers);
                if (m === 'PUT') return await horarioGeneralCtrl.update(hgId, body, headers);
                if (m === 'DELETE') return await horarioGeneralCtrl.delete(hgId, headers);
                return notFound('Ruta no encontrada');
            }
            case 'reportes': {
                const sub = segments[1] || '';
                if (sub === 'financiero' && m === 'GET') return await reporteCtrl.getFinanciero(query, headers);
                if (sub === 'asistencia' && m === 'GET') return await reporteCtrl.getAsistencia(query, headers);
                if (sub === 'planilla' && m === 'GET') return await reporteCtrl.getPlanilla(query, headers);
                return notFound('Ruta no encontrada');
            }
            case 'tutores': {
                const sub = segments[1] || '';
                if (!sub) {
                    if (m === 'GET') return await tutorCtrl.getAll(query, headers);
                    return notFound('Ruta no encontrada');
                }
                if (sub === 'search' && m === 'GET') return await tutorCtrl.search(query, headers);
                if (sub === 'cedula') {
                    const documento = segments[2] || '';
                    if (m === 'GET' && documento) return await tutorCtrl.getByCedula(documento, headers);
                    return notFound('Ruta no encontrada');
                }
                return notFound('Ruta no encontrada');
            }
            case 'health':
                return ok({ status: 'OK', timestamp: new Date().toISOString(), uptime: 0 });
            default:
                return notFound('Ruta no encontrada');
        }
    } catch (e) {
        console.error('[browserApi] Error no controlado:', e);
        return err(500, 'Error interno del servidor');
    }
}

export { ensureReady };
export default { handleRequest, ensureReady };
