/**
 * ============================================
 * CONTROLADOR: DASHBOARD
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import EstudianteModel from '../models/Estudiante.js';
import DocenteModel from '../models/Docente.js';
import CursoModel from '../models/Curso.js';
import PagoModel from '../models/Pago.js';
import AsistenciaModel from '../models/Asistencia.js';
import PensionModel from '../models/Pension.js';

const safe = (p, fallback) => p.catch(() => fallback);

export const getGeneral = async (req, res) => {
    try {
        const [estudiantesStats, docentesStats, cursosStats, asistenciasStats, pagosStats] = await Promise.all([
            safe(EstudianteModel.getStats(), { total: 0, activos: 0, inactivos: 0, egresados: 0, retirados: 0 }),
            safe(DocenteModel.getStats(), { total: 0, activos: 0, inactivos: 0 }),
            safe(CursoModel.getStats(), { total: 0, total_horas: 0 }),
            safe(AsistenciaModel.getStats(), { total: 0, presentes: 0, ausentes: 0, tardanzas: 0, justificados: 0 }),
            safe(PagoModel.getStats(), { total: 0, completados: 0, pendientes: 0, cancelados: 0, total_monto: 0, total_pagado: 0, total_pendiente: 0 }),
        ]);

        res.json({
            success: true,
            data: {
                estudiantes: {
                    total: Number(estudiantesStats.total) || 0,
                    activos: Number(estudiantesStats.activos) || 0,
                    inactivos: Number(estudiantesStats.inactivos) || 0,
                    egresados: Number(estudiantesStats.egresados) || 0,
                    retirados: Number(estudiantesStats.retirados) || 0,
                },
                docentes: {
                    total: Number(docentesStats.total) || 0,
                    activos: Number(docentesStats.activos) || 0,
                    inactivos: Number(docentesStats.inactivos) || 0,
                },
                cursos: {
                    total: Number(cursosStats.total) || 0,
                    total_horas: Number(cursosStats.total_horas) || 0,
                },
                pagos: {
                    total: Number(pagosStats.total) || 0,
                    completados: Number(pagosStats.completados) || 0,
                    pendientes: Number(pagosStats.pendientes) || 0,
                    cancelados: Number(pagosStats.cancelados) || 0,
                    total_monto: Number(pagosStats.total_monto) || 0,
                    total_pagado: Number(pagosStats.total_pagado) || 0,
                    total_pendiente: Number(pagosStats.total_pendiente) || 0,
                },
                asistencias: {
                    total: Number(asistenciasStats.total) || 0,
                    presentes: Number(asistenciasStats.presentes) || 0,
                    ausentes: Number(asistenciasStats.ausentes) || 0,
                    tardanzas: Number(asistenciasStats.tardanzas) || 0,
                    justificados: Number(asistenciasStats.justificados) || 0,
                },
            },
        });
    } catch (error) {
        console.error('❌ Dashboard general error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener datos del dashboard',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getAcademic = async (req, res) => {
    try {
        const [estudiantesPorGrado, rendimientoGeneral, asistenciasRecientes] = await Promise.all([
            safe(EstudianteModel.getByGrado ? EstudianteModel.getByGrado() : Promise.resolve([]), []),
            safe(EstudianteModel.getRendimientoGeneral ? EstudianteModel.getRendimientoGeneral() : Promise.resolve({ promedio: 0, aprobados: 0, desaprobados: 0 }), { promedio: 0, aprobados: 0, desaprobados: 0 }),
            safe(AsistenciaModel.getRecientes ? AsistenciaModel.getRecientes(10) : Promise.resolve([]), []),
        ]);

        // Build a simple recent-attendance summary from the latest dates in getRecientes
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

        res.json({
            success: true,
            data: {
                estudiantes_por_grado: (estudiantesPorGrado || []).map((g) => ({
                    grado: g.grado,
                    total: Number(g.total) || 0,
                })),
                rendimiento_general: {
                    promedio: Number(rendimientoGeneral.promedio) || 0,
                    aprobados: Number(rendimientoGeneral.aprobados) || 0,
                    desaprobados: Number(rendimientoGeneral.desaprobados) || 0,
                },
                asistencias_recientes: asistenciasResumen,
            },
        });
    } catch (error) {
        console.error('❌ Dashboard academic error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener datos académicos',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export const getFinancial = async (req, res) => {
    try {
        const [ingresos, cartera, pagosRecientes, pensionStats] = await Promise.all([
            safe(PagoModel.getIngresosMensuales ? PagoModel.getIngresosMensuales(12) : Promise.resolve([]), []),
            safe(PagoModel.getCartera ? PagoModel.getCartera() : Promise.resolve({ total_pendientes: 0, total_pendiente: 0, vencidas: 0, total_vencido: 0 }), { total_pendientes: 0, total_pendiente: 0, vencidas: 0, total_vencido: 0 }),
            safe(PagoModel.getRecientes ? PagoModel.getRecientes(10) : Promise.resolve([]), []),
            safe(PensionModel.getEstadisticas ? PensionModel.getEstadisticas() : Promise.resolve({ total: 0, pagadas: 0, pendientes: 0, vencidas: 0, monto_total: 0, monto_pagado: 0, monto_pendiente: 0 }), { total: 0, pagadas: 0, pendientes: 0, vencidas: 0, monto_total: 0, monto_pagado: 0, monto_pendiente: 0 }),
        ]);

        res.json({
            success: true,
            data: {
                ingresos_mensuales: (ingresos || []).map((i) => ({
                    mes: i.mes,
                    mes_nombre: i.mes_nombre,
                    cantidad: Number(i.cantidad) || 0,
                    total: Number(i.total) || 0,
                })),
                cartera: {
                    total_pendientes: Number(cartera.total_pendientes) || 0,
                    total_pendiente: Number(cartera.total_pendiente) || 0,
                    vencidas: Number(cartera.vencidas) || 0,
                    total_vencido: Number(cartera.total_vencido) || 0,
                },
                pensiones: {
                    total: Number(pensionStats.total) || 0,
                    pagadas: Number(pensionStats.pagadas) || 0,
                    pendientes: Number(pensionStats.pendientes) || 0,
                    vencidas: Number(pensionStats.vencidas) || 0,
                    monto_total: Number(pensionStats.monto_total) || 0,
                    monto_pagado: Number(pensionStats.monto_pagado) || 0,
                    monto_pendiente: Number(pensionStats.monto_pendiente) || 0,
                },
                pagos_recientes: (pagosRecientes || []).map((p) => ({
                    id: p.id,
                    fecha: p.fecha_pago,
                    estudiante: p.estudiante_nombre,
                    monto: Number(p.monto) || 0,
                    estado: p.estado,
                })),
            },
        });
    } catch (error) {
        console.error('❌ Dashboard financial error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener datos financieros',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export default {
    getGeneral,
    getAcademic,
    getFinancial,
};
