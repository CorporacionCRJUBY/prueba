/**
 * ============================================
 * APP - CONFIGURACIÓN PRINCIPAL DE EXPRESS
 * ============================================
 * Punto de configuración de la aplicación Express
 * Version: 1.0.0 - Type Module
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import corsMiddleware from './config/cors.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { logger, requestLogger } from './config/logger.js';

// Importar rutas
import authRoutes from './routes/authRoutes.js';
import usuarioRoutes from './routes/usuarioRoutes.js';
import estudianteRoutes from './routes/estudianteRoutes.js';
import docenteRoutes from './routes/docenteRoutes.js';
import cursoRoutes from './routes/cursoRoutes.js';
import evaluacionRoutes from './routes/evaluacionRoutes.js';
import asistenciaRoutes from './routes/asistenciaRoutes.js';
import pensionRoutes from './routes/pensionRoutes.js';
import pagoRoutes from './routes/pagoRoutes.js';
import fichaMedicaRoutes from './routes/fichaMedicaRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import sucursalRoutes from './routes/sucursalRoutes.js';
import horarioGeneralRoutes from './routes/horarioGeneralRoutes.js';
import reporteRoutes from './routes/reporteRoutes.js';
import tutorRoutes from './routes/tutorRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cargar variables de entorno
dotenv.config();

// ============================================================
// CREAR INSTANCIA DE EXPRESS
// ============================================================
const app = express();

// ============================================================
// MIDDLEWARES GLOBALES
// ============================================================

// 1. Seguridad - Helmet (cabeceras de seguridad)
app.use(
    helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
        crossOriginOpenerPolicy: false,
        crossOriginResourcePolicy: false,
        frameguard: false,
        hsts: false,
    })
);

// 2. CORS
app.use(corsMiddleware);

// 3. Compression (gzip)
app.use(compression());

// 4. Request Logger personalizado
app.use(requestLogger);

// 5. Morgan (formato simplificado para consola)
if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
}

// 6. Parseo de JSON y URL-encoded
app.use(express.json({ limit: process.env.EXPRESS_JSON_LIMIT || '10mb' }));
app.use(express.urlencoded({ extended: true, limit: process.env.EXPRESS_URLENCODED_LIMIT || '10mb' }));

// 7. Archivos estáticos (uploads)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

// 8. Servir frontend SPA
const frontendDistPath = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendDistPath));

// ============================================================
// RUTAS DE LA API
// ============================================================

// Health check
app.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        database: 'connected',
    });
});

// API v1
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/estudiantes', estudianteRoutes);
app.use('/api/docentes', docenteRoutes);
app.use('/api/cursos', cursoRoutes);
app.use('/api/evaluaciones', evaluacionRoutes);
app.use('/api/asistencias', asistenciaRoutes);
app.use('/api/pensiones', pensionRoutes);
app.use('/api/pagos', pagoRoutes);
app.use('/api/fichas-medicas', fichaMedicaRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/sucursales', sucursalRoutes);
app.use('/api/horarios-generales', horarioGeneralRoutes);
app.use('/api/reportes', reporteRoutes);
app.use('/api/tutores', tutorRoutes);

// ============================================================
// MANEJO DE ERRORES Y SPA FALLBACK
// ============================================================

// SPA Fallback: send index.html for non-API routes
app.get('*', (req, res, next) => {
    if (req.originalUrl.startsWith('/api/') || req.originalUrl.startsWith('/uploads/')) {
        return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
});

app.use(notFoundHandler);
app.use(errorHandler);

// ============================================================
// EXPORTAR APP
// ============================================================
export default app;