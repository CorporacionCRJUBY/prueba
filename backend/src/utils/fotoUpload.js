/**
 * ============================================
 * FOTO UPLOAD UTILS
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOADS_ROOT = path.join(__dirname, '..', '..', 'uploads');

const MIME_EXTENSIONS = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
};

const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * Guarda una imagen en formato base64 en el sistema de archivos
 * @param {Object} params - Parámetros de la función
 * @param {string} params.base64Data - Datos de la imagen en base64
 * @param {string} params.entidad - Nombre de la entidad (estudiantes, docentes)
 * @param {string|number} params.id - ID del registro
 * @param {Object} params.req - Objeto request de Express
 * @returns {string} URL de la imagen guardada
 */
export function guardarFotoBase64({ base64Data, entidad, id, req }) {
    if (!base64Data || typeof base64Data !== 'string') {
        throw new Error('No se recibió ninguna imagen');
    }

    const match = base64Data.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (!match) {
        throw new Error('Formato de imagen inválido');
    }

    const mimeType = match[1];
    const base64Content = match[2];
    const extension = MIME_EXTENSIONS[mimeType];

    if (!extension) {
        throw new Error('Tipo de imagen no permitido. Usa JPG, PNG, WEBP o GIF');
    }

    const buffer = Buffer.from(base64Content, 'base64');

    if (buffer.length > MAX_SIZE_BYTES) {
        throw new Error('La imagen no debe superar los 5MB');
    }

    const carpetaDestino = path.join(UPLOADS_ROOT, entidad);
    fs.mkdirSync(carpetaDestino, { recursive: true });

    // Eliminar archivos anteriores del mismo ID con cualquier extensión
    Object.values(MIME_EXTENSIONS).forEach((ext) => {
        const previo = path.join(carpetaDestino, `${id}.${ext}`);
        if (fs.existsSync(previo)) {
            try { fs.unlinkSync(previo); } catch (_) { /* noop */ }
        }
    });

    const nombreArchivo = `${id}.${extension}`;
    const rutaArchivo = path.join(carpetaDestino, nombreArchivo);
    fs.writeFileSync(rutaArchivo, buffer);

    const protocolo = req.protocol || 'http';
    const host = req.get('host') || 'localhost:5000';
    const cacheBuster = Date.now();

    return `${protocolo}://${host}/uploads/${entidad}/${nombreArchivo}?v=${cacheBuster}`;
}

export default { guardarFotoBase64 };