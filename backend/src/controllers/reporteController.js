/**
 * ============================================
 * CONTROLADOR: REPORTES
 * ============================================
 * Genera reportes financieros y de asistencia.
 * Acceso exclusivo: SUPER_ADMIN y ADMIN.
 *
 * Reportes disponibles:
 *  - Financiero: resumen de pensiones, pagos, saldos por estudiante/curso/sucursal
 *  - Asistencia: historial de asistencia por estudiante, grupo, sección o total
 *  - Planilla de Asistencia: formato mensual estilo Excel (CL_JULIO.xlsx)
 * ============================================
 */

import { promisePool } from '../config/database.js';

/**
 * Reporte financiero general o filtrado por sucursal/curso/estudiante.
 * GET /api/reportes/financiero?fecha_desde=&fecha_hasta=&sucursal_id=&curso_id=
 */
export const getReporteFinanciero = async (req, res) => {
    try {
        const { fecha_desde, fecha_hasta, sucursal_id } = req.query;

        const params = [];
        let whereE = '';
        let whereP = '';

        if (sucursal_id) {
            whereE = 'AND e.sucursal_id = ?';
            whereP = 'AND e.sucursal_id = ?';
            params.push(sucursal_id, sucursal_id);
        }

        // 1. Resumen de pensiones
        const [pensionesResumen] = await promisePool.query(`
            SELECT 
                COUNT(DISTINCT p.id) as total_pensiones,
                COALESCE(SUM(p.monto), 0) as monto_total,
                COALESCE(SUM(CASE WHEN p.estado = 'PAGADA' THEN p.monto ELSE 0 END), 0) as monto_pagado,
                COALESCE(SUM(CASE WHEN p.estado != 'PAGADA' THEN p.monto ELSE 0 END), 0) as monto_pendiente,
                COUNT(CASE WHEN p.estado = 'PAGADA' THEN 1 END) as pensiones_pagadas,
                COUNT(CASE WHEN p.estado != 'PAGADA' THEN 1 END) as pensiones_pendientes
            FROM pensiones p
            LEFT JOIN estudiantes e ON p.estudiante_id = e.id
            WHERE 1=1 ${whereE}
        `, sucursal_id ? [sucursal_id] : []);

        // 2. Pagos en el período
        const pagosParams = [];
        let pagosWhere = 'WHERE 1=1';
        if (fecha_desde) { pagosWhere += ' AND pg.fecha_pago >= ?'; pagosParams.push(fecha_desde); }
        if (fecha_hasta) { pagosWhere += ' AND pg.fecha_pago <= ?'; pagosParams.push(fecha_hasta); }
        if (sucursal_id) { pagosWhere += ' AND e.sucursal_id = ?'; pagosParams.push(sucursal_id); }

        const [pagosResumen] = await promisePool.query(`
            SELECT 
                COUNT(*) as total_pagos,
                COALESCE(SUM(pg.monto), 0) as monto_total,
                COALESCE(SUM(CASE WHEN pg.estado = 'COMPLETADO' THEN pg.monto ELSE 0 END), 0) as monto_completado,
                COALESCE(SUM(CASE WHEN pg.estado = 'PENDIENTE' THEN pg.monto ELSE 0 END), 0) as monto_pendiente,
                COUNT(CASE WHEN pg.estado = 'COMPLETADO' THEN 1 END) as pagos_completados,
                COUNT(CASE WHEN pg.estado = 'PENDIENTE' THEN 1 END) as pagos_pendientes
            FROM pagos pg
            LEFT JOIN estudiantes e ON pg.estudiante_id = e.id
            ${pagosWhere}
        `, pagosParams);

        // 3. Detalle por estudiante
        const [porEstudiante] = await promisePool.query(`
            SELECT 
                e.id, e.codigo, e.nombres, e.apellidos,
                g.nombre as grado_nombre,
                sc.nombre as sucursal_nombre,
                COALESCE(SUM(p.monto), 0) as pension_total,
                COALESCE(SUM(CASE WHEN p.estado = 'PAGADA' THEN p.monto ELSE 0 END), 0) as pension_pagada,
                COALESCE(SUM(CASE WHEN p.estado != 'PAGADA' THEN p.monto ELSE 0 END), 0) as pension_pendiente,
                COALESCE(SUM(pg.monto), 0) as pagos_total,
                COUNT(DISTINCT p.id) as num_pensiones,
                COUNT(pg.id) as num_pagos
            FROM estudiantes e
            LEFT JOIN pensiones p ON e.id = p.estudiante_id
            LEFT JOIN pagos pg ON e.id = pg.estudiante_id AND pg.estado = 'COMPLETADO'
            LEFT JOIN grados g ON e.grado_id = g.id
            LEFT JOIN sucursales sc ON e.sucursal_id = sc.id
            WHERE e.activo = 1 ${whereE}
            GROUP BY e.id
            ORDER BY e.apellidos, e.nombres
        `, sucursal_id ? [sucursal_id] : []);

        // 4. Detalle por sucursal
        const [porSucursal] = await promisePool.query(`
            SELECT 
                sc.id, sc.nombre, sc.zona,
                COUNT(DISTINCT e.id) as total_estudiantes,
                COALESCE(SUM(p.monto), 0) as pension_total,
                COALESCE(SUM(CASE WHEN p.estado = 'PAGADA' THEN p.monto ELSE 0 END), 0) as pension_pagada,
                COALESCE(SUM(CASE WHEN p.estado != 'PAGADA' THEN p.monto ELSE 0 END), 0) as pension_pendiente
            FROM sucursales sc
            LEFT JOIN estudiantes e ON sc.id = e.sucursal_id AND e.activo = 1
            LEFT JOIN pensiones p ON e.id = p.estudiante_id
            WHERE sc.activo = 1
            GROUP BY sc.id
            ORDER BY sc.nombre
        `);

        res.json({
            success: true,
            data: {
                periodo: { fecha_desde: fecha_desde || null, fecha_hasta: fecha_hasta || null },
                resumen: {
                    pensiones: pensionesResumen[0] || {},
                    pagos: pagosResumen[0] || {},
                },
                por_estudiante: porEstudiante || [],
                por_sucursal: porSucursal || [],
                generado_en: new Date().toISOString(),
                generado_por: req.user?.id || null,
            },
        });
    } catch (error) {
        console.error('❌ Reporte financiero error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar el reporte financiero',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

/**
 * Reporte de asistencia — historial total, por grupo/sección o por estudiante.
 * GET /api/reportes/asistencia?fecha_desde=&fecha_hasta=&grado_id=&seccion_id=&sucursal_id=&curso_id=
 */
export const getReporteAsistencia = async (req, res) => {
    try {
        const { fecha_desde, fecha_hasta, grado_id, seccion_id, sucursal_id, curso_id, estudiante_id } = req.query;

        const conditions = ['e.activo = 1'];
        const params = [];

        if (sucursal_id) { conditions.push('e.sucursal_id = ?'); params.push(sucursal_id); }
        if (grado_id) { conditions.push('e.grado_id = ?'); params.push(grado_id); }
        if (seccion_id) { conditions.push('e.seccion_id = ?'); params.push(seccion_id); }
        if (estudiante_id) { conditions.push('a.estudiante_id = ?'); params.push(estudiante_id); }
        if (curso_id) { conditions.push('a.curso_id = ?'); params.push(curso_id); }
        if (fecha_desde) { conditions.push('a.fecha >= ?'); params.push(fecha_desde); }
        if (fecha_hasta) { conditions.push('a.fecha <= ?'); params.push(fecha_hasta); }

        const where = `WHERE ${conditions.join(' AND ')}`;

        // 1. Resumen general
        const [resumen] = await promisePool.query(`
            SELECT 
                COUNT(*) as total_registros,
                COUNT(DISTINCT a.estudiante_id) as total_estudiantes,
                SUM(CASE WHEN a.tipo = 'P' OR a.tipo = 'PRESENTE' THEN 1 ELSE 0 END) as presentes,
                SUM(CASE WHEN a.tipo = 'A' OR a.tipo = 'AUSENTE' THEN 1 ELSE 0 END) as ausentes,
                SUM(CASE WHEN a.tipo = 'T' OR a.tipo = 'TARDANZA' THEN 1 ELSE 0 END) as tardanzas,
                SUM(CASE WHEN a.tipo = 'O' THEN 1 ELSE 0 END) as online,
                SUM(CASE WHEN a.tipo = 'U' THEN 1 ELSE 0 END) as ausentes_injustificadas,
                SUM(CASE WHEN a.tipo = 'E' THEN 1 ELSE 0 END) as ausentes_justificadas,
                ROUND(
                    SUM(CASE WHEN a.tipo = 'P' OR a.tipo = 'PRESENTE' THEN 1 ELSE 0 END) * 100.0 / 
                    NULLIF(COUNT(*), 0), 1
                ) as porcentaje_asistencia
            FROM asistencias a
            LEFT JOIN estudiantes e ON a.estudiante_id = e.id
            ${where}
        `, params);

        // 2. Detalle por estudiante
        const [porEstudiante] = await promisePool.query(`
            SELECT 
                e.id, e.codigo, e.nombres, e.apellidos,
                g.nombre as grado_nombre,
                s.nombre as seccion_nombre,
                sc.nombre as sucursal_nombre,
                COUNT(a.id) as total_registros,
                SUM(CASE WHEN a.tipo = 'P' OR a.tipo = 'PRESENTE' THEN 1 ELSE 0 END) as presentes,
                SUM(CASE WHEN a.tipo = 'A' OR a.tipo = 'AUSENTE' THEN 1 ELSE 0 END) as ausentes,
                SUM(CASE WHEN a.tipo = 'T' OR a.tipo = 'TARDANZA' THEN 1 ELSE 0 END) as tardanzas,
                SUM(CASE WHEN a.tipo = 'O' THEN 1 ELSE 0 END) as online,
                SUM(CASE WHEN a.tipo = 'U' THEN 1 ELSE 0 END) as ausentes_injustificadas,
                SUM(CASE WHEN a.tipo = 'E' THEN 1 ELSE 0 END) as ausentes_justificadas,
                ROUND(
                    SUM(CASE WHEN a.tipo = 'P' OR a.tipo = 'PRESENTE' THEN 1 ELSE 0 END) * 100.0 / 
                    NULLIF(COUNT(a.id), 0), 1
                ) as porcentaje_asistencia
            FROM estudiantes e
            LEFT JOIN asistencias a ON e.id = a.estudiante_id
            LEFT JOIN grados g ON e.grado_id = g.id
            LEFT JOIN secciones s ON e.seccion_id = s.id
            LEFT JOIN sucursales sc ON e.sucursal_id = sc.id
            ${where}
            GROUP BY e.id
            ORDER BY e.apellidos, e.nombres
        `, params);

        // 3. Detalle por grupo (grado)
        const [porGrado] = await promisePool.query(`
            SELECT 
                g.id, g.nombre as grado_nombre,
                COUNT(DISTINCT e.id) as total_estudiantes,
                COUNT(a.id) as total_registros,
                SUM(CASE WHEN a.tipo = 'P' OR a.tipo = 'PRESENTE' THEN 1 ELSE 0 END) as presentes,
                SUM(CASE WHEN a.tipo = 'A' OR a.tipo = 'AUSENTE' THEN 1 ELSE 0 END) as ausentes,
                SUM(CASE WHEN a.tipo = 'T' OR a.tipo = 'TARDANZA' THEN 1 ELSE 0 END) as tardanzas,
                ROUND(
                    SUM(CASE WHEN a.tipo = 'P' OR a.tipo = 'PRESENTE' THEN 1 ELSE 0 END) * 100.0 / 
                    NULLIF(COUNT(a.id), 0), 1
                ) as porcentaje_asistencia
            FROM grados g
            LEFT JOIN estudiantes e ON g.id = e.grado_id AND e.activo = 1
            LEFT JOIN asistencias a ON e.id = a.estudiante_id
            WHERE g.activo = 1
            ${grado_id ? 'AND g.id = ?' : ''}
            ${fecha_desde ? 'AND a.fecha >= ?' : ''}
            ${fecha_hasta ? 'AND a.fecha <= ?' : ''}
            GROUP BY g.id
            ORDER BY g.orden, g.nombre
        `, [grado_id, fecha_desde, fecha_hasta].filter(Boolean));

        res.json({
            success: true,
            data: {
                filtros: { fecha_desde, fecha_hasta, grado_id, seccion_id, sucursal_id, curso_id, estudiante_id },
                resumen: resumen[0] || {},
                por_estudiante: porEstudiante || [],
                por_grado: porGrado || [],
                generado_en: new Date().toISOString(),
            },
        });
    } catch (error) {
        console.error('❌ Reporte asistencia error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar el reporte de asistencia',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

/**
 * Planilla de Asistencia — formato mensual estilo Excel (CL_JULIO.xlsx).
 * Devuelve una matriz con estudiantes × días del mes con códigos de asistencia.
 * 
 * GET /api/reportes/planilla?mes=YYYY-MM&grado_id=&seccion_id=&sucursal_id=
 * 
 * Códigos: O=Online, U=Unexcused, A/E=Excused, P=Present, X=Weekend
 */
export const getPlanillaAsistencia = async (req, res) => {
    try {
        const { mes, grado_id, seccion_id, sucursal_id } = req.query;

        if (!mes) {
            return res.status(400).json({
                success: false,
                message: 'Debe especificar el mes en formato YYYY-MM',
            });
        }

        const [year, month] = mes.split('-').map(Number);
        const daysInMonth = new Date(year, month, 0).getDate();

        // Lista de estudiantes filtrados
        const estConditions = ['e.activo = 1'];
        const estParams = [];
        if (grado_id) { estConditions.push('e.grado_id = ?'); estParams.push(grado_id); }
        if (seccion_id) { estConditions.push('e.seccion_id = ?'); estParams.push(seccion_id); }
        if (sucursal_id) { estConditions.push('e.sucursal_id = ?'); estParams.push(sucursal_id); }

        const [estudiantes] = await promisePool.query(`
            SELECT e.id, e.codigo, e.nombres, e.apellidos,
                   g.nombre as grado_nombre,
                   s.nombre as seccion_nombre,
                   sc.nombre as sucursal_nombre,
                   sc.zona as sucursal_zona
            FROM estudiantes e
            LEFT JOIN grados g ON e.grado_id = g.id
            LEFT JOIN secciones s ON e.seccion_id = s.id
            LEFT JOIN sucursales sc ON e.sucursal_id = sc.id
            WHERE ${estConditions.join(' AND ')}
            ORDER BY e.apellidos, e.nombres
        `, estParams);

        // Asistencias del mes
        const [asistencias] = await promisePool.query(`
            SELECT a.estudiante_id, a.fecha, a.tipo
            FROM asistencias a
            WHERE a.fecha >= ? AND a.fecha <= ?
        `, [`${mes}-01`, `${mes}-${String(daysInMonth).padStart(2, '0')}`]);

        // Construir mapa: estudiante_id -> { dia -> tipo }
        const asistenciaMap = {};
        for (const a of asistencias) {
            const day = parseInt(String(a.fecha).split('-')[2], 10);
            if (!asistenciaMap[a.estudiante_id]) asistenciaMap[a.estudiante_id] = {};
            asistenciaMap[a.estudiante_id][day] = a.tipo;
        }

        // Generar cabecera de días
        const diasHeader = [];
        const weekendDays = [];
        for (let d = 1; d <= daysInMonth; d++) {
            const date = new Date(year, month - 1, d);
            const dow = date.getDay(); // 0=Dom, 6=Sab
            const isWeekend = dow === 0 || dow === 6;
            diasHeader.push({ dia: d, dia_semana: dow, es_fin_semana: isWeekend });
            if (isWeekend) weekendDays.push(d);
        }

        // Generar filas de estudiantes con sus códigos por día
        const filas = estudiantes.map(est => {
            const codigos = {};
            let totalP = 0, totalA = 0, totalT = 0, totalO = 0, totalU = 0, totalE = 0;

            for (let d = 1; d <= daysInMonth; d++) {
                const diaInfo = diasHeader[d - 1];
                if (diaInfo.es_fin_semana) {
                    codigos[d] = 'X'; // Weekend
                } else {
                    const tipo = asistenciaMap[est.id]?.[d];
                    if (tipo) {
                        codigos[d] = tipo;
                        if (tipo === 'P' || tipo === 'PRESENTE') totalP++;
                        else if (tipo === 'A' || tipo === 'AUSENTE') totalA++;
                        else if (tipo === 'T' || tipo === 'TARDANZA') totalT++;
                        else if (tipo === 'O') totalO++;
                        else if (tipo === 'U') totalU++;
                        else if (tipo === 'E') totalE++;
                    } else {
                        codigos[d] = ''; // Sin registro
                    }
                }
            }

            return {
                estudiante_id: est.id,
                codigo: est.codigo,
                apellidos: est.apellidos,
                nombres: est.nombres,
                grado: est.grado_nombre || '',
                seccion: est.seccion_nombre || '',
                sucursal: est.sucursal_nombre || '',
                codigos,
                totales: {
                    P: totalP,
                    A: totalA,
                    T: totalT,
                    O: totalO,
                    U: totalU,
                    E: totalE,
                },
            };
        });

        // Obtener info de la escuela (nombre, encargado front desk)
        const [sucursalesInfo] = await promisePool.query(`
            SELECT id, nombre, zona, direccion, telefono, email 
            FROM sucursales WHERE activo = 1
        `);

        res.json({
            success: true,
            data: {
                escuela: {
                    nombre: 'New Direction Academy',
                    sucursales: sucursalesInfo,
                },
                mes,
                mes_nombre: new Date(year, month - 1).toLocaleDateString('es', { month: 'long', year: 'numeric' }),
                dias: diasHeader,
                dias_fin_semana: weekendDays,
                codigos_leyenda: {
                    'P': 'Presente',
                    'O': 'Online',
                    'U': 'Ausencia Injustificada',
                    'A': 'Ausente',
                    'E': 'Ausencia Justificada',
                    'T': 'Tardanza',
                    'X': 'Fin de semana',
                },
                estudiantes: filas,
                total_estudiantes: filas.length,
            },
        });
    } catch (error) {
        console.error('❌ Planilla asistencia error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al generar la planilla de asistencia',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export default {
    getReporteFinanciero,
    getReporteAsistencia,
    getPlanillaAsistencia,
};
