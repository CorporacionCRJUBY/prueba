/**
 * Sucursal Model — CRUD for campus/branch management
 */
import { promisePool } from '../config/database.js';

class Sucursal {
  static async findAll() {
    const [rows] = await promisePool.query(
      `SELECT * FROM sucursales ORDER BY id ASC`
    );
    return rows;
  }

  static async findById(id) {
    const [rows] = await promisePool.query(
      `SELECT * FROM sucursales WHERE id = ?`,
      [id]
    );
    return rows[0] || null;
  }

  static async create(data) {
    const {
      nombre, zona, direccion = null, telefono = null, email = null,
      horario_apertura = '07:00', horario_cierre = '15:00', activo = true,
    } = data;
    const [result] = await promisePool.query(
      `INSERT INTO sucursales (nombre, zona, direccion, telefono, email, horario_apertura, horario_cierre, activo)
       VALUES (?,?,?,?,?,?,?,?)`,
      [nombre, zona, direccion, telefono, email, horario_apertura, horario_cierre, activo ? 1 : 0]
    );
    return this.findById(result.insertId);
  }

  static async update(id, data) {
    const fields = [];
    const values = [];
    const allowed = ['nombre', 'zona', 'direccion', 'telefono', 'email', 'horario_apertura', 'horario_cierre', 'activo'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(key === 'activo' ? (data[key] ? 1 : 0) : data[key]);
      }
    }
    if (fields.length === 0) return this.findById(id);
    values.push(id);
    await promisePool.query(`UPDATE sucursales SET ${fields.join(', ')} WHERE id = ?`, values);
    return this.findById(id);
  }

  static async delete(id) {
    await promisePool.query(`DELETE FROM sucursales WHERE id = ?`, [id]);
    return true;
  }

  static async getStats() {
    const [sucRows] = await promisePool.query(`SELECT COUNT(*) as total FROM sucursales WHERE activo = 1`);
    const [estRows] = await promisePool.query(`SELECT sucursal_id, COUNT(*) as total FROM estudiantes WHERE activo = 1 GROUP BY sucursal_id`);
    return {
      total: sucRows[0].total,
      estudiantesPorSucursal: estRows,
    };
  }
}

export default Sucursal;
