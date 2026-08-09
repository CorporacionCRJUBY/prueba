/**
 * ============================================
 * MODELO: CUOTA
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import { promisePool } from '../config/database.js';

class CuotaModel {
    static async findByPension(pensionId) {
        try {
            const query = `
                SELECT 
                    c.*,
                    DATE_FORMAT(c.fecha_vencimiento, '%Y-%m-%d') as fecha_vencimiento_formateada,
                    DATE_FORMAT(c.fecha_pago, '%Y-%m-%d') as fecha_pago_formateada,
                    DATEDIFF(c.fecha_vencimiento, CURDATE()) as dias_para_vencer,
                    CASE 
                        WHEN c.estado = 'PAGADA' THEN TRUE 
                        ELSE FALSE 
                    END as pagada
                FROM cuotas c
                WHERE c.pension_id = ?
                ORDER BY c.numero_cuota ASC
            `;
            const [rows] = await promisePool.query(query, [pensionId]);
            return rows;
        } catch (error) {
            console.error('❌ Error en findByPension cuotas:', error);
            throw error;
        }
    }

    static async create(data) {
        try {
            const {
                pension_id,
                numero_cuota,
                fecha_vencimiento,
                monto,
                estado,
                saldo_pendiente,
                fecha_pago,
                monto_pagado,
                comprobante_pago,
                metodo_pago,
                observaciones,
            } = data;

            const query = `
                INSERT INTO cuotas (
                    pension_id, 
                    numero_cuota, 
                    fecha_vencimiento, 
                    monto,
                    saldo_pendiente,
                    estado,
                    fecha_pago,
                    monto_pagado,
                    comprobante_pago,
                    metodo_pago,
                    observaciones
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;

            const [result] = await promisePool.query(query, [
                pension_id,
                numero_cuota,
                fecha_vencimiento,
                monto,
                saldo_pendiente || monto,
                estado || 'PENDIENTE',
                fecha_pago || null,
                monto_pagado || 0,
                comprobante_pago || null,
                metodo_pago || null,
                observaciones || null,
            ]);

            return result.insertId;
        } catch (error) {
            console.error('❌ Error en create cuota:', error);
            throw error;
        }
    }

    static async deleteByPension(pensionId) {
        try {
            const [result] = await promisePool.query('DELETE FROM cuotas WHERE pension_id = ?', [pensionId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('❌ Error en deleteByPension cuotas:', error);
            throw error;
        }
    }
}

export default CuotaModel;