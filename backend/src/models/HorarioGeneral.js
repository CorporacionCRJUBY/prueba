/**
 * HorarioGeneral Model — General schedule (Mon-Fri) CRUD
 */
import { promisePool } from '../config/database.js';

const DIAS_ORDEN = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES'];

class HorarioGeneral {
  static async findAll(filters = {}) {
    const conditions = ['hg.activo = 1'];
    const values = [];
    if (filters.sucursal_id) {
      conditions.push('hg.sucursal_id = ?');
      values.push(filters.sucursal_id);
    }
    if (filters.grado_id) {
      conditions.push('hg.grado_id = ?');
      values.push(filters.grado_id);
    }
    if (filters.seccion_id) {
      conditions.push('hg.seccion_id = ?');
      values.push(filters.seccion_id);
    }
    if (filters.dia_semana) {
      conditions.push('hg.dia_semana = ?');
      values.push(filters.dia_semana);
    }
    const [rows] = await promisePool.query(
      `SELECT hg.*, c.nombre as curso_nombre, c.codigo as curso_codigo,
              d.nombres as docente_nombres, d.apellidos as docente_apellidos,
              g.nombre as grado_nombre, s.nombre as sucursal_nombre, s.zona as sucursal_zona
       FROM horarios_generales hg
       LEFT JOIN cursos c ON hg.curso_id = c.id
       LEFT JOIN docentes d ON hg.docente_id = d.id
       LEFT JOIN grados g ON hg.grado_id = g.id
       LEFT JOIN sucursales s ON hg.sucursal_id = s.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY hg.sucursal_id, hg.grado_id,
                CASE hg.dia_semana
                  WHEN 'LUNES' THEN 1 WHEN 'MARTES' THEN 2 WHEN 'MIERCOLES' THEN 3
                  WHEN 'JUEVES' THEN 4 WHEN 'VIERNES' THEN 5 ELSE 99 END,
                hg.hora_inicio`,
      values
    );
    return rows;
  }

  static async findById(id) {
    const [rows] = await promisePool.query(
      `SELECT hg.*, c.nombre as curso_nombre, d.nombres as docente_nombres, d.apellidos as docente_apellidos
       FROM horarios_generales hg
       LEFT JOIN cursos c ON hg.curso_id = c.id
       LEFT JOIN docentes d ON hg.docente_id = d.id
       WHERE hg.id = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async create(data) {
    const {
      sucursal_id = null, grado_id = null, seccion_id = null,
      curso_id = null, docente_id = null,
      dia_semana, hora_inicio, hora_fin,
      aula = null, materia = null, observaciones = null, activo = true,
    } = data;
    const [result] = await promisePool.query(
      `INSERT INTO horarios_generales
       (sucursal_id, grado_id, seccion_id, curso_id, docente_id, dia_semana, hora_inicio, hora_fin, aula, materia, observaciones, activo)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [sucursal_id, grado_id, seccion_id, curso_id, docente_id, dia_semana, hora_inicio, hora_fin, aula, materia, observaciones, activo ? 1 : 0]
    );
    return this.findById(result.insertId);
  }

  static async update(id, data) {
    const fields = [];
    const values = [];
    const allowed = ['sucursal_id', 'grado_id', 'seccion_id', 'curso_id', 'docente_id', 'dia_semana', 'hora_inicio', 'hora_fin', 'aula', 'materia', 'observaciones', 'activo'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(key === 'activo' ? (data[key] ? 1 : 0) : data[key]);
      }
    }
    if (fields.length === 0) return this.findById(id);
    values.push(id);
    await promisePool.query(`UPDATE horarios_generales SET ${fields.join(', ')} WHERE id = ?`, values);
    return this.findById(id);
  }

  static async delete(id) {
    await promisePool.query(`DELETE FROM horarios_generales WHERE id = ?`, [id]);
    return true;
  }

  static async getByDocente(docenteId) {
    const [rows] = await promisePool.query(
      `SELECT hg.*, c.nombre as curso_nombre, g.nombre as grado_nombre, s.nombre as sucursal_nombre
       FROM horarios_generales hg
       LEFT JOIN cursos c ON hg.curso_id = c.id
       LEFT JOIN grados g ON hg.grado_id = g.id
       LEFT JOIN sucursales s ON hg.sucursal_id = s.id
       WHERE hg.docente_id = ? AND hg.activo = 1
       ORDER BY CASE hg.dia_semana
                  WHEN 'LUNES' THEN 1 WHEN 'MARTES' THEN 2 WHEN 'MIERCOLES' THEN 3
                  WHEN 'JUEVES' THEN 4 WHEN 'VIERNES' THEN 5 ELSE 99 END,
                hg.hora_inicio`,
      [docenteId]
    );
    return rows;
  }
}

export default HorarioGeneral;
