/**
 * ============================================
 * LOGGER - CONFIGURACIÓN DE WINSTON
 * ============================================
 * Sistema de logging centralizado para la aplicación
 * Version: 1.0.0 - Type Module
 */

import winston from 'winston';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

// ============================================================
// DIRECTORIO DE LOGS
// ============================================================
const LOG_DIR = path.join(__dirname, '../../logs');

// Crear directorio de logs si no existe
if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
}

// ============================================================
// NIVELES DE LOG PERSONALIZADOS
// ============================================================
const customLevels = {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    verbose: 4,
    debug: 5,
    silly: 6,
};

// ============================================================
// COLORES PARA NIVELES
// ============================================================
const customColors = {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    verbose: 'cyan',
    debug: 'blue',
    silly: 'gray',
};

winston.addColors(customColors);

// ============================================================
// FORMATOS DE LOG
// ============================================================

// Formato para consola (con colores)
const consoleFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.colorize({ all: true }),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
        const metaStr = Object.keys(meta).length ? `\n${JSON.stringify(meta, null, 2)}` : '';
        return `[${timestamp}] ${level}: ${message}${metaStr}`;
    })
);

// Formato para archivos (JSON estructurado)
const fileFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.json()
);

// ============================================================
// CONFIGURACIÓN PRINCIPAL DEL LOGGER
// ============================================================
export const loggerConfig = {
    level: process.env.LOG_LEVEL || 'info',
    levels: customLevels,
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.splat(),
        winston.format.json()
    ),
    defaultMeta: {
        service: 'academix-api',
        environment: process.env.NODE_ENV || 'development',
    },
    transports: [
        // Consola - siempre activa
        new winston.transports.Console({
            format: consoleFormat,
            level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
        }),
        // Archivo de errores - solo errores
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'error.log'),
            level: 'error',
            format: fileFormat,
            maxsize: 10485760,
            maxFiles: 5,
            tailable: true,
        }),
        // Archivo combinado - todos los logs
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'combined.log'),
            format: fileFormat,
            maxsize: 10485760,
            maxFiles: 5,
            tailable: true,
        }),
    ],
    exceptionHandlers: [
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'exceptions.log'),
            format: fileFormat,
            maxsize: 10485760,
            maxFiles: 5,
        }),
    ],
    rejectionHandlers: [
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'rejections.log'),
            format: fileFormat,
            maxsize: 10485760,
            maxFiles: 5,
        }),
    ],
    exitOnError: false,
};

// ============================================================
// CREAR LOGGER PRINCIPAL
// ============================================================
export const logger = winston.createLogger(loggerConfig);

// ============================================================
// CREAR LOGGER PERSONALIZADO POR MÓDULO
// ============================================================
export const createLogger = (module) => {
    const moduleLogger = winston.createLogger({
        ...loggerConfig,
        defaultMeta: {
            ...loggerConfig.defaultMeta,
            module: module,
        },
    });

    return moduleLogger;
};

// ============================================================
// LOGGER PARA HTTP REQUESTS
// ============================================================
export const httpLogger = winston.createLogger({
    level: 'http',
    levels: customLevels,
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.json()
    ),
    transports: [
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'http.log'),
            maxsize: 10485760,
            maxFiles: 5,
            tailable: true,
        }),
        new winston.transports.Console({
            format: consoleFormat,
            level: 'http',
        }),
    ],
});

// ============================================================
// LOGGER PARA AUDITORÍA
// ============================================================
export const auditLogger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.json()
    ),
    transports: [
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'audit.log'),
            maxsize: 10485760,
            maxFiles: 10,
            tailable: true,
        }),
    ],
});

// ============================================================
// LOGGER PARA RENDIMIENTO
// ============================================================
export const performanceLogger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.json()
    ),
    transports: [
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'performance.log'),
            maxsize: 10485760,
            maxFiles: 5,
            tailable: true,
        }),
    ],
});

// ============================================================
// FUNCIÓN PARA LIMPIAR LOGS ANTIGUOS
// ============================================================
export const cleanOldLogs = (daysToKeep = 30) => {
    try {
        const files = fs.readdirSync(LOG_DIR);
        const now = Date.now();
        const maxAge = daysToKeep * 24 * 60 * 60 * 1000;

        files.forEach((file) => {
            const filePath = path.join(LOG_DIR, file);
            const stats = fs.statSync(filePath);
            const fileAge = now - stats.mtimeMs;

            if (fileAge > maxAge) {
                fs.unlinkSync(filePath);
                logger.info(`🗑️ Log antiguo eliminado: ${file}`);
            }
        });
    } catch (error) {
        logger.error('❌ Error al limpiar logs antiguos:', error);
    }
};

// ============================================================
// FUNCIÓN PARA OBTENER ESTADÍSTICAS DE LOGS
// ============================================================
export const getLogStats = () => {
    try {
        const files = fs.readdirSync(LOG_DIR);
        const stats = {
            totalFiles: files.length,
            totalSize: 0,
            files: [],
        };

        files.forEach((file) => {
            const filePath = path.join(LOG_DIR, file);
            const fileStats = fs.statSync(filePath);
            stats.totalSize += fileStats.size;
            stats.files.push({
                name: file,
                size: fileStats.size,
                sizeMB: (fileStats.size / 1024 / 1024).toFixed(2),
                modified: fileStats.mtime,
            });
        });

        return stats;
    } catch (error) {
        logger.error('❌ Error al obtener estadísticas de logs:', error);
        return null;
    }
};

// ============================================================
// MIDDLEWARE PARA LOGGING DE REQUESTS
// ============================================================
export const requestLogger = (req, res, next) => {
    const start = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - start;
        const logData = {
            method: req.method,
            url: req.originalUrl || req.url,
            status: res.statusCode,
            duration: `${duration}ms`,
            ip: req.ip || req.connection?.remoteAddress,
            userAgent: req.headers['user-agent'] || 'unknown',
            userId: req.user?.id || 'anonymous',
            query: req.query,
        };

        if (res.statusCode >= 500) {
            logger.error('❌ Request error:', logData);
        } else if (res.statusCode >= 400) {
            logger.warn('⚠️ Request warning:', logData);
        } else {
            httpLogger.http('📡 Request:', logData);
        }
    });

    next();
};

export default {
    logger,
    createLogger,
    httpLogger,
    auditLogger,
    performanceLogger,
    requestLogger,
    cleanOldLogs,
    getLogStats,
    loggerConfig,
};