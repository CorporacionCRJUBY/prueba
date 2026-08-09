/**
 * ============================================
 * MODELO: PENSIÓN
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';
import CuotaModel from './Cuota.js';

class PensionModel {
    static async findAll(filters = {}) {
        try {
            const { estudiante_id, estado, mes_desde, mes_hasta, year } = filters;

            let query = `
                SELECT 
                    p.*,
                    CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre,
                    est.codigo as estudiante_codigo,
                    DATE_FORMAT(p.mes, '%Y-%m') as mes_formateado,
                    DATE_FORMAT(p.fecha_vencimiento, '%Y-%m-%d') as fecha_vencimiento_formateada,
                    (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id) as total_cuotas,
                    (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id AND c.estado = 'PAGADA') as cuotas_pagadas,
                    (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id AND c.estado = 'PENDIENTE') as cuotas_pendientes,
                    (SELECT SUM(c.monto_pagado) FROM cuotas c WHERE c.pension_id = p.id) as total_pagado,
                    (SELECT SUM(c.saldo_pendiente) FROM cuotas c WHERE c.pension_id = p.id) as total_pendiente,
                    CASE 
                        WHEN (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id) = 
                             (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id AND c.estado = 'PAGADA')
                        THEN 'PAGADA'
                        WHEN p.mes < CURDATE() AND p.estado != 'PAGADA' THEN 'VENCIDA'
                        ELSE p.estado
                    END as estado_actual
                FROM pensiones p
                LEFT JOIN estudiantes est ON p.estudiante_id = est.id
                WHERE 1=1
            `;

            const params = [];

            if (estudiante_id) {
                query += ' AND p.estudiante_id = ?';
                params.push(estudiante_id);
            }
            if (estado) {
                query += ' AND p.estado = ?';
                params.push(estado);
            }
            if (mes_desde) {
                query += ' AND p.mes >= ?';
                params.push(mes_desde);
            }
            if (mes_hasta) {
                query += ' AND p.mes <= ?';
                params.push(mes_hasta);
            }
            if (year) {
                query += ' AND YEAR(p.mes) = ?';
                params.push(year);
            }

            query += ' ORDER BY p.mes DESC, est.apellidos ASC';

            const [rows] = await promisePool.query(query, params);
            return rows;
        } catch (error) {
            console.error('❌ Error en findAll pensiones:', error);
            throw error;
        }
    }

    static async findByEstudianteId(estudianteId) {
        try {
            const query = `
                SELECT 
                    p.*,
                    DATE_FORMAT(p.mes, '%Y-%m') as mes_formateado,
                    DATE_FORMAT(p.fecha_vencimiento, '%Y-%m-%d') as fecha_vencimiento_formateada,
                    (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id) as total_cuotas,
                    (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id AND c.estado = 'PAGADA') as cuotas_pagadas,
                    (SELECT COUNT(*) FROM cuotas c WHERE c.pension_id = p.id AND c.estado = 'PENDIENTE') as cuotas_pendientes,
                    (SELECT SUM(c.monto_pagado) FROM cuotas c WHERE c.pension_id = p.id) as total_pagado,
                    (SELECT SUM(c.saldo_pendiente) FROM cuotas c WHERE c.pension_id = p.id) as total_pendiente
                FROM pensiones p
                WHERE p.estudiante_id = ?
                ORDER BY p.mes DESC
            `;
            const [rows] = await promisePool.query(query, [estudianteId]);
            return rows;
        } catch (error) {
            console.error('❌ Error en findByEstudianteId pensiones:', error);
            throw error;
        }
    }

    static async findById(id) {
        try {
            const query = `
                SELECT 
                    p.*,
                    CONCAT(est.nombres, ' ', est.apellidos) as estudiante_nombre,
                    est.codigo as estudiante_codigo,
                    DATE_FORMAT(p.mes, '%Y-%m') as mes_formateado,
                    DATE_FORMAT(p.fecha_vencimiento, '%Y-%m-%d') as fecha_vencimiento_formateada,
                    DATE_FORMAT(p.created_at, '%Y-%m-%d %H:%i') as creado_formateado,
                    DATE_FORMAT(p.updated_at, '%Y-%m-%d %H:%i') as actualizado_formateado
                FROM pensiones p
                LEFT JOIN estudiantes est ON p.estudiante_id = est.id
                WHERE p.id = ?
            `;
            const [rows] = await promisePool.query(query, [id]);
            return rows[0] || null;
        } catch (error) {
            console.error('❌ Error en findById pensión:', error);
            throw error;
        }
    }

    static async create(data) {
        try {
            const {
                estudiante_id,
                mes,
                monto,
                fecha_vencimiento,
                estado,
                observaciones,
                numero_cuotas = 10,
            } = data;

            const [estudiante] = await promisePool.query(
                'SELECT id FROM estudiantes WHERE id = ? AND activo = 1',
                [estudiante_id]
            );

            if (estudiante.length === 0) {
                throw new Error('Estudiante no encontrado');
            }

            const [existing] = await promisePool.query(
                'SELECT id FROM pensiones WHERE estudiante_id = ? AND mes = ?',
                [estudiante_id, mes]
            );

            if (existing.length > 0) {
                throw new Error('Ya existe una pensión para este estudiante en el mes especificado');
            }

            const query = `
                INSERT INTO pensiones (
                    estudiante_id, 
                    mes, 
                    monto, 
                    fecha_vencimiento, 
                    estado, 
                    observaciones
                ) VALUES (?, ?, ?, ?, ?, ?)
            `;

            const [result] = await promisePool.query(query, [
                estudiante_id,
                mes,
                monto,
                fecha_vencimiento || null,
                estado || 'PENDIENTE',
                observaciones || null,
            ]);

            const pensionId = result.insertId;

            if (numero_cuotas > 0) {
                await this.generarCuotas(pensionId, numero_cuotas);
            }

            return pensionId;
        } catch (error) {
            console.error('❌ Error en create pensión:', error);
            throw error;
        }
    }

    static async update(id, data) {
        try {
            const fields = [];
            const params = [];

            const allowedFields = ['mes', 'monto', 'fecha_vencimiento', 'estado', 'observaciones'];

            allowedFields.forEach((field) => {
                if (data[field] !== undefined) {
                    fields.push(`${field} = ?`);
                    params.push(data[field]);
                }
            });

            if (fields.length === 0) {
                return this.findById(id);
            }

            fields.push('updated_at = NOW()');
            params.push(id);

            const query = `
                UPDATE pensiones 
                SET ${fields.join(', ')} 
                WHERE id = ?
            `;

            await promisePool.query(query, params);
            return this.findById(id);
        } catch (error) {
            console.error('❌ Error en update pensión:', error);
            throw error;
        }
    }

    static async delete(id) {
        try {
            await CuotaModel.deleteByPension(id);

            const [result] = await promisePool.query('DELETE FROM pensiones WHERE id = ?', [id]);

            return result.affectedRows > 0;
        } catch (error) {
            console.error('❌ Error en delete pensión:', error);
            throw error;
        }
    }

    static async generarCuotas(pensionId, numeroCuotas = 10) {
        try {
            const pension = await this.findById(pensionId);
            if (!pension) {
                throw new Error('Pensión no encontrada');
            }

            if (numeroCuotas < 1 || numeroCuotas > 12) {
                throw new Error('El número de cuotas debe estar entre 1 y 12');
            }

            const montoCuota = parseFloat((pension.monto / numeroCuotas).toFixed(2));

            const sumaCuotas = montoCuota * (numeroCuotas - 1);
            const ultimaCuota = parseFloat((pension.monto - sumaCuotas).toFixed(2));

            const fechaInicio = new Date(pension.mes);
            const year = fechaInicio.getFullYear();
            const month = fechaInicio.getMonth();

            await CuotaModel.deleteByPension(pensionId);

            let cuotasCreadas = 0;

            for (let i = 0; i < numeroCuotas; i++) {
                const fechaVencimiento = new Date(year, month + i, 10);

                if (fechaVencimiento.getDay() === 0) {
                    fechaVencimiento.setDate(fechaVencimiento.getDate() + 1);
                } else if (fechaVencimiento.getDay() === 6) {
                    fechaVencimiento.setDate(fechaVencimiento.getDate() + 2);
                }

                const cuotaData = {
                    pension_id: pensionId,
                    numero_cuota: i + 1,
                    fecha_vencimiento: fechaVencimiento.toISOString().split('T')[0],
                    monto: i === numeroCuotas - 1 ? ultimaCuota : montoCuota,
                    estado: 'PENDIENTE',
                    saldo_pendiente: i === numeroCuotas - 1 ? ultimaCuota : montoCuota,
                    observaciones: `Cuota ${i + 1} de ${numeroCuotas}`,
                };

                await CuotaModel.create(cuotaData);
                cuotasCreadas++;
            }

            return cuotasCreadas;
        } catch (error) {
            console.error('❌ Error en generarCuotas:', error);
            throw error;
        }
    }

    static async getResumen(filters = {}) {
        try {
            const { year = new Date().getFullYear() } = filters;

            const query = `
                SELECT 
                    COUNT(DISTINCT p.id) as total_pensiones,
                    COUNT(DISTINCT p.estudiante_id) as total_estudiantes,
                    SUM(p.monto) as monto_total,
                    SUM(CASE WHEN p.estado = 'PAGADA' THEN p.monto ELSE 0 END) as monto_pagado,
                    SUM(CASE WHEN p.estado = 'PENDIENTE' THEN p.monto ELSE 0 END) as monto_pendiente,
                    SUM(CASE WHEN p.estado = 'VENCIDA' THEN p.monto ELSE 0 END) as monto_vencido,
                    YEAR(p.mes) as año,
                    MONTH(p.mes) as mes,
                    DATE_FORMAT(p.mes, '%Y-%m') as periodo
                FROM pensiones p
                WHERE YEAR(p.mes) = ?
                GROUP BY YEAR(p.mes), MONTH(p.mes)
                ORDER BY p.mes DESC
            `;

            const [rows] = await promisePool.query(query, [year]);
            return rows;
        } catch (error) {
            console.error('❌ Error en getResumen pensiones:', error);
            throw error;
        }
    }

    static async getEstadisticas() {
        try {
            const query = `
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN estado = 'PAGADA' THEN 1 ELSE 0 END) as pagadas,
                    SUM(CASE WHEN estado = 'PENDIENTE' THEN 1 ELSE 0 END) as pendientes,
                    SUM(CASE WHEN estado = 'VENCIDA' THEN 1 ELSE 0 END) as vencidas,
                    SUM(monto) as monto_total,
                    SUM(CASE WHEN estado = 'PAGADA' THEN monto ELSE 0 END) as monto_pagado,
                    SUM(CASE WHEN estado IN ('PENDIENTE', 'VENCIDA') THEN monto ELSE 0 END) as monto_pendiente
                FROM pensiones
                WHERE YEAR(mes) = YEAR(CURDATE())
            `;

            const [rows] = await promisePool.query(query);
            return rows[0] || {
                total: 0,
                pagadas: 0,
                pendientes: 0,
                vencidas: 0,
                monto_total: 0,
                monto_pagado: 0,
                monto_pendiente: 0,
            };
        } catch (error) {
            console.error('❌ Error en getEstadisticas pensiones:', error);
            throw error;
        }
    }
}

export default PensionModel;