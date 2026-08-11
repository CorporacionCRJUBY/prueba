/**
 * ============================================
 * CONTROLADOR: TUTORES / BUSCADOR DE TUTORES
 * ============================================
 * Permite buscar tutores/encargados por cédula (número de documento)
 * y obtener una tarjeta virtual con QR que contiene los datos del
 * estudiante asociado.
 *
 * Acceso: SUPER_ADMIN, ADMIN, SECRETARIA, DOCENTE
 * ============================================
 */

import EstudianteModel from '../models/Estudiante.js';
import { promisePool } from '../config/database.js';

/**
 * Buscar tutores por término (nombre, documento, teléfono, email).
 * GET /api/tutores/search?q=
 */
export const searchTutores = async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || q.trim().length < 2) {
            return res.status(400).json({
                success: false,
                message: 'El término de búsqueda debe tener al menos 2 caracteres',
            });
        }

        const tutores = await EstudianteModel.searchTutores(q.trim());

        res.json({
            success: true,
            data: tutores || [],
            count: (tutores || []).length,
        });
    } catch (error) {
        console.error('❌ Search tutores error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al buscar tutores',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

/**
 * Obtener la tarjeta virtual de un tutor por su número de documento (cédula).
 * Devuelve los datos del tutor + estudiantes asociados + datos para generar QR.
 * GET /api/tutores/cedula/:documento
 */
export const getTutorByCedula = async (req, res) => {
    try {
        const { documento } = req.params;

        if (!documento) {
            return res.status(400).json({
                success: false,
                message: 'Debe proporcionar un número de documento',
            });
        }

        const estudiantes = await EstudianteModel.findByEncargadoDocumento(documento);

        if (!estudiantes || estudiantes.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No se encontró ningún tutor con ese número de documento',
            });
        }

        // Tomar los datos del tutor del primer estudiante
        const primero = estudiantes[0];
        const tutor = {
            nombre: primero.encargado_nombre,
            apellidos: primero.encargado_apellidos,
            parentesco: primero.encargado_parentesco,
            telefono: primero.encargado_telefono,
            email: primero.encargado_email,
            direccion: primero.encargado_direccion,
            ocupacion: primero.encargado_ocupacion,
            documento_tipo: primero.encargado_documento_tipo,
            documento_numero: primero.encargado_documento_numero,
        };

        // Datos para QR — contiene ID/cédula del estudiante + info general
        const tarjetasQR = estudiantes.map(est => ({
            estudiante_id: est.id,
            codigo: est.codigo,
            cedula: est.numero_documento,
            nombres: est.nombres,
            apellidos: est.apellidos,
            grado: est.grado_nombre,
            seccion: est.seccion_nombre,
            sucursal: est.sucursal_nombre,
            sucursal_zona: est.sucursal_zona,
            foto_url: est.foto_url,
            // Payload del QR — info compacta
            qr_payload: JSON.stringify({
                id: est.id,
                codigo: est.codigo,
                cedula: est.numero_documento,
                nombre: `${est.nombres} ${est.apellidos}`,
                grado: est.grado_nombre,
                sucursal: est.sucursal_nombre,
                tipo: 'NDA_STUDENT_CARD',
            }),
        }));

        res.json({
            success: true,
            data: {
                tutor,
                estudiantes: tarjetasQR,
                total_estudiantes: tarjetasQR.length,
            },
        });
    } catch (error) {
        console.error('❌ Get tutor by cedula error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener la tarjeta del tutor',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

/**
 * Listar todos los tutores únicos (para directorio).
 * GET /api/tutores
 */
export const getAllTutores = async (req, res) => {
    try {
        const { search } = req.query;

        const term = search ? `%${search}%` : '%';
        const [rows] = await promisePool.query(`
            SELECT DISTINCT
                e.encargado_nombre,
                e.encargado_apellidos,
                e.encargado_parentesco,
                e.encargado_telefono,
                e.encargado_email,
                e.encargado_documento_tipo,
                e.encargado_documento_numero,
                COUNT(DISTINCT e.id) as total_estudiantes,
                GROUP_CONCAT(DISTINCT CONCAT(e.nombres, ' ', e.apellidos) SEPARATOR ', ') as nombres_estudiantes
            FROM estudiantes e
            WHERE e.activo = 1
              AND e.encargado_documento_numero IS NOT NULL
              AND e.encargado_documento_numero != ''
              AND (
                e.encargado_nombre LIKE ? OR
                e.encargado_apellidos LIKE ? OR
                e.encargado_documento_numero LIKE ? OR
                e.encargado_telefono LIKE ?
              )
            GROUP BY e.encargado_documento_numero
            ORDER BY e.encargado_apellidos, e.encargado_nombre
            LIMIT 100
        `, [term, term, term, term]);

        res.json({
            success: true,
            data: rows || [],
            count: (rows || []).length,
        });
    } catch (error) {
        console.error('❌ Get all tutores error:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener la lista de tutores',
            ...(process.env.NODE_ENV === 'development' && { error: error.message }),
        });
    }
};

export default {
    searchTutores,
    getTutorByCedula,
    getAllTutores,
};
