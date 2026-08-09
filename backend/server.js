/**
 * ============================================
 * SERVER - PUNTO DE ENTRADA
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import dotenv from 'dotenv';
import os from 'os';
import { testConnection, initDatabase } from './src/config/database.js';
import { logger, cleanOldLogs } from './src/config/logger.js';
import app from './src/app.js';

// Cargar variables de entorno
dotenv.config();

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

// ============================================================
// LOGS DE INICIO - Mostrar siempre en consola
// ============================================================
console.log('========================================');
console.log('🚀 ACADEMIX - BACKEND');
console.log('========================================');
console.log(`📡 Puerto: ${PORT}`);
console.log(`🌐 Host: ${HOST}`);
console.log(`🔧 Entorno: ${process.env.NODE_ENV || 'development'}`);
console.log('========================================');

// Nombres de interfaces "virtuales"
const VIRTUAL_IFACE_PATTERN =
    /(virtualbox|vbox|vmware|hyper-v|vethernet|wsl|docker|veth|loopback|tailscale|zerotier|tap|tun|utun|ppp)/i;

const REAL_IFACE_PATTERN = /(wi-?fi|wlan|ethernet|^eth|^en0|^en1)/i;

/**
 * Detecta automáticamente las IPs de red local
 */
const getLocalNetworkIPs = () => {
    const interfaces = os.networkInterfaces();
    const candidates = [];

    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                candidates.push({ name, address: iface.address });
            }
        }
    }

    const score = ({ name, address }) => {
        if (VIRTUAL_IFACE_PATTERN.test(name)) return 3;
        if (REAL_IFACE_PATTERN.test(name)) return 0;
        if (/^192\.168\./.test(address)) return 1;
        return 2;
    };

    candidates.sort((a, b) => score(a) - score(b));

    return {
        primary: candidates[0] || null,
        all: candidates,
    };
};

// ============================================================
// INICIAR SERVIDOR
// ============================================================
const startServer = async () => {
    try {
        console.log('📊 Conectando a la base de datos...');
        
        // Verificar conexión a la base de datos
        const dbConnected = await testConnection();
        if (!dbConnected) {
            console.warn('⚠️ Servidor iniciando sin conexión a la base de datos');
            logger.warn('⚠️ Servidor iniciando sin conexión a la base de datos');
        } else {
            console.log('✅ Conexión a la base de datos establecida');
            logger.info('✅ Conexión a la base de datos establecida');
            // Inicializar schema + seed (si la base está vacía)
            await initDatabase();
        }

        // Limpiar logs antiguos (30 días)
        cleanOldLogs(30);

        // Iniciar servidor
        app.listen(PORT, HOST, () => {
            console.log('========================================');
            console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
            console.log(`💚 Health check: http://localhost:${PORT}/health`);
            console.log('========================================');
            
            logger.info(`🚀 Servidor corriendo en http://localhost:${PORT}`);
            logger.info(`💚 Health check: http://localhost:${PORT}/health`);

            const { primary, all } = getLocalNetworkIPs();
            if (primary) {
                console.log(`📱 IP activa detectada automáticamente: http://${primary.address}:${PORT} (${primary.name})`);
                console.log(`   El frontend detecta esta IP solo — no hace falta configurar nada manualmente`);
                
                logger.info(`📱 IP activa detectada automáticamente: http://${primary.address}:${PORT} (${primary.name})`);

                const others = all.filter((ip) => ip.address !== primary.address);
                if (others.length > 0) {
                    console.log('   Otras IPs de esta máquina (normalmente de VirtualBox/WSL/Hyper-V, ignoralas):');
                    others.forEach((ip) => console.log(`   → http://${ip.address}:${PORT} (${ip.name})`));
                    
                    others.forEach((ip) => logger.info(`   → http://${ip.address}:${PORT} (${ip.name})`));
                }
            } else {
                console.log('⚠️ No se detectó ninguna interfaz de red local (¿estás sin WiFi/Ethernet conectado?)');
                logger.warn('⚠️ No se detectó ninguna interfaz de red local (¿estás sin WiFi/Ethernet conectado?)');
            }
        });
    } catch (error) {
        console.error('❌ Error al iniciar el servidor:', error);
        logger.error('❌ Error al iniciar el servidor:', error);
        process.exit(1);
    }
};

// Manejar señales de terminación
process.on('SIGINT', () => {
    console.log('🛑 Recibida señal SIGINT, cerrando servidor...');
    logger.info('🛑 Recibida señal SIGINT, cerrando servidor...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('🛑 Recibida señal SIGTERM, cerrando servidor...');
    logger.info('🛑 Recibida señal SIGTERM, cerrando servidor...');
    process.exit(0);
});

// Manejar errores no capturados
process.on('uncaughtException', (error) => {
    console.error('❌ Error no capturado:', error);
    logger.error('❌ Error no capturado:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Promesa rechazada no manejada:', { reason, promise });
    logger.error('❌ Promesa rechazada no manejada:', { reason, promise });
    process.exit(1);
});

startServer();

export default app;