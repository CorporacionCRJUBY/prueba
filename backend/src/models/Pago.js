/**
 * ============================================
 * MODELO: PAGO
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';

class PagoModel {
    static async findAll(filters = {}) {
        const {
            estudiante_id,
            cuota_id,
            estado,
            fecha_desde,
            fecha_hasta,
            limit,
            sortBy,
            sortOrder,
        } = filters;
        let query = `
            SELECT p.*,
                   cu.numero_cuota,
                   cu.pension_id,
                   pe.mes as pension_mes,
                   pe.monto as pension_monto,
                   CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre,
                   est.codigo as estudiante_codigo
            FROM pagos p
            LEFT JOIN cuotas cu ON p.cuota_id = cu.id
            LEFT JOIN pensiones pe ON cu.pension_id = pe.id
            LEFT JOIN estudiantes est ON p.estudiante_id = est.id
            WHERE 1=1
        `;
        const params = [];

        if (estudiante_id) {
            query += ' AND p.estudiante_id = ?';
            params.push(estudiante_id);
        }
        if (cuota_id) {
            query += ' AND p.cuota_id = ?';
            params.push(cuota_id);
        }
        if (estado) {
            query += ' AND p.estado = ?';
            params.push(estado);
        }
        if (fecha_desde) {
            query += ' AND p.fecha_pago >= ?';
            params.push(fecha_desde);
        }
        if (fecha_hasta) {
            query += ' AND p.fecha_pago <= ?';
            params.push(fecha_hasta);
        }

        const allowedSort = ['fecha_pago', 'monto', 'created_at', 'estado'];
        const orderBy = allowedSort.includes(sortBy) ? sortBy : 'fecha_pago';
        const order = sortOrder === 'ASC' ? 'ASC' : 'DESC';
        query += ` ORDER BY p.${orderBy} ${order}`;

        if (limit) {
            query += ' LIMIT ?';
            params.push(Number(limit));
        }

        const [rows] = await promisePool.query(query, params);
        return rows;
    }

    static async findByEstudianteId(estudianteId) {
        const query = `
            SELECT p.*,
                   cu.numero_cuota,
                   cu.pension_id,
                   pe.mes as pension_mes,
                   pe.estado as pension_estado
            FROM pagos p
            LEFT JOIN cuotas cu ON p.cuota_id = cu.id
            LEFT JOIN pensiones pe ON cu.pension_id = pe.id
            WHERE p.estudiante_id = ?
            ORDER BY p.fecha_pago DESC
        `;
        const [rows] = await promisePool.query(query, [estudianteId]);
        return rows;
    }

    static async findById(id) {
        const query = `
            SELECT p.*,
                   cu.numero_cuota,
                   cu.pension_id,
                   pe.mes as pension_mes,
                   CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre
            FROM pagos p
            LEFT JOIN cuotas cu ON p.cuota_id = cu.id
            LEFT JOIN pensiones pe ON cu.pension_id = pe.id
            LEFT JOIN estudiantes est ON p.estudiante_id = est.id
            WHERE p.id = ?
        `;
        const [rows] = await promisePool.query(query, [id]);
        return rows[0] || null;
    }

    static async create(data) {
        const { estudiante_id, cuota_id, monto, fecha_pago, medio_pago, tipo_pago, estado, referencia } = data;

        if (!estudiante_id) {
            throw new Error('El estudiante es requerido');
        }
        if (!monto || Number(monto) <= 0) {
            throw new Error('El monto debe ser mayor a 0');
        }

        const connection = await promisePool.getConnection();

        try {
            await connection.beginTransaction();

            let cuota = null;
            if (cuota_id) {
                const [cuotaRows] = await connection.query('SELECT * FROM cuotas WHERE id = ? FOR UPDATE', [
                    cuota_id,
                ]);
                cuota = cuotaRows[0];
                if (!cuota) {
                    throw new Error('La cuota indicada no existe');
                }
                if (cuota.estado === 'PAGADA') {
                    throw new Error('Esta cuota ya se encuentra pagada en su totalidad');
                }
            }

            const [result] = await connection.query(
                `INSERT INTO pagos (estudiante_id, cuota_id, fecha_pago, monto, tipo_pago, medio_pago, referencia, estado)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    estudiante_id,
                    cuota_id || null,
                    fecha_pago || new Date().toISOString().split('T')[0],
                    monto,
                    tipo_pago || 'PENSION',
                    medio_pago || 'EFECTIVO',
                    referencia || null,
                    estado || 'COMPLETADO',
                ]
            );

            const pagoId = result.insertId;

            if (cuota && (estado || 'COMPLETADO') === 'COMPLETADO') {
                const nuevoMontoPagado = parseFloat(cuota.monto_pagado || 0) + parseFloat(monto);
                let nuevoSaldo = parseFloat(cuota.monto) - nuevoMontoPagado;
                if (nuevoSaldo < 0) nuevoSaldo = 0;
                const nuevoEstadoCuota = nuevoSaldo <= 0 ? 'PAGADA' : 'PARCIAL';

                await connection.query(
                    `UPDATE cuotas
                     SET monto_pagado = ?, saldo_pendiente = ?, estado = ?,
                         fecha_pago = ?, metodo_pago = ?, comprobante_pago = ?, updated_at = NOW()
                     WHERE id = ?`,
                    [
                        nuevoMontoPagado,
                        nuevoSaldo,
                        nuevoEstadoCuota,
                        fecha_pago || new Date().toISOString().split('T')[0],
                        medio_pago || 'EFECTIVO',
                        referencia || null,
                        cuota.id,
                    ]
                );

                if (cuota.pension_id) {
                    const [cuotasPension] = await connection.query(
                        'SELECT estado FROM cuotas WHERE pension_id = ?',
                        [cuota.pension_id]
                    );
                    const todasPagadas =
                        cuotasPension.length > 0 && cuotasPension.every((c) => c.estado === 'PAGADA');
                    await connection.query(
                        'UPDATE pensiones SET estado = ?, updated_at = NOW() WHERE id = ?',
                        [todasPagadas ? 'PAGADA' : 'PENDIENTE', cuota.pension_id]
                    );
                }
            }

            await connection.commit();
            return pagoId;
        } catch (error) {
            await connection.rollback();
            console.error('❌ Error en create pago:', error);
            throw error;
        } finally {
            connection.release();
        }
    }

    static async update(id, data) {
        const fields = [];
        const params = [];

        ['monto', 'fecha_pago', 'medio_pago', 'tipo_pago', 'estado', 'referencia'].forEach((key) => {
            if (data[key] !== undefined) {
                fields.push(`${key} = ?`);
                params.push(data[key]);
            }
        });

        if (fields.length === 0) return this.findById(id);

        params.push(id);
        const query = `UPDATE pagos SET ${fields.join(', ')} WHERE id = ?`;
        await promisePool.query(query, params);
        return this.findById(id);
    }

    static async delete(id) {
        const [result] = await promisePool.query('DELETE FROM pagos WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }

    static async getTotalPagadoByEstudiante(estudianteId) {
        const query = `
            SELECT SUM(monto) as total
            FROM pagos
            WHERE estudiante_id = ? AND estado = 'COMPLETADO'
        `;
        const [rows] = await promisePool.query(query, [estudianteId]);
        return rows[0]?.total || 0;
    }

    static async getStats(filters = {}) {
        const { fecha_inicio, fecha_fin } = filters;
        let query = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN estado = 'COMPLETADO' THEN 1 ELSE 0 END) as completados,
                SUM(CASE WHEN estado = 'PENDIENTE' THEN 1 ELSE 0 END) as pendientes,
                SUM(CASE WHEN estado = 'CANCELADO' THEN 1 ELSE 0 END) as cancelados,
                SUM(monto) as total_monto,
                SUM(CASE WHEN estado = 'COMPLETADO' THEN monto ELSE 0 END) as total_pagado,
                SUM(CASE WHEN estado = 'PENDIENTE' THEN monto ELSE 0 END) as total_pendiente
            FROM pagos
            WHERE 1=1
        `;
        const params = [];

        if (fecha_inicio) {
            query += ' AND fecha_pago >= ?';
            params.push(fecha_inicio);
        }
        if (fecha_fin) {
            query += ' AND fecha_pago <= ?';
            params.push(fecha_fin);
        }

        const [rows] = await promisePool.query(query, params);
        return rows[0] || {
            total: 0,
            completados: 0,
            pendientes: 0,
            cancelados: 0,
            total_monto: 0,
            total_pagado: 0,
            total_pendiente: 0,
        };
    }

    static async getIngresosMensuales(limit = 12) {
        const query = `
            SELECT 
                DATE_FORMAT(fecha_pago, '%Y-%m') as mes,
                DATE_FORMAT(fecha_pago, '%b %Y') as mes_nombre,
                COUNT(*) as cantidad,
                SUM(monto) as total
            FROM pagos
            WHERE estado = 'COMPLETADO'
              AND fecha_pago >= DATE_SUB(CURDATE(), INTERVAL ? MONTH)
            GROUP BY DATE_FORMAT(fecha_pago, '%Y-%m'), DATE_FORMAT(fecha_pago, '%b %Y')
            ORDER BY mes DESC
        `;
        const [rows] = await promisePool.query(query, [limit]);
        return rows;
    }

    static async getCartera() {
        const query = `
            SELECT 
                COUNT(*) as total_pendientes,
                SUM(saldo_pendiente) as total_pendiente,
                COUNT(CASE WHEN DATEDIFF(CURDATE(), fecha_vencimiento) > 30 AND estado != 'PAGADA' THEN 1 END) as vencidas,
                SUM(CASE WHEN DATEDIFF(CURDATE(), fecha_vencimiento) > 30 AND estado != 'PAGADA' THEN saldo_pendiente ELSE 0 END) as total_vencido
            FROM cuotas
            WHERE estado != 'PAGADA'
        `;
        const [rows] = await promisePool.query(query);
        return rows[0] || {
            total_pendientes: 0,
            total_pendiente: 0,
            vencidas: 0,
            total_vencido: 0,
        };
    }

    static async getRecientes(limit = 10) {
        const query = `
            SELECT p.*, 
                   CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre,
                   est.codigo as estudiante_codigo
            FROM pagos p
            LEFT JOIN estudiantes est ON p.estudiante_id = est.id
            ORDER BY p.fecha_pago DESC, p.id DESC
            LIMIT ?
        `;
        const [rows] = await promisePool.query(query, [Number(limit)]);
        return rows;
    }
}

export default PagoModel;