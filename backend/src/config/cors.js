/**
 * ============================================
 * CORS CONFIGURATION
 * ============================================
 */

import cors from 'cors';

// Orígenes de desarrollo local (siempre permitidos)
const devOrigins = [
    'http://localhost:5173',
    'http://localhost:5000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5000',
    'https://corporacioncrjuby.github.io',
    "ais-dev-hkzdkzoncp2igzbnapytw3-41817770548.us-west1.run.app",

];

// Patrones que cubren CUALQUIER dispositivo en la red local
const LAN_ORIGIN_PATTERNS = [
    /^https?:\/\/localhost(:\d+)?$/,
    /^https?:\/\/127\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$/,
    /^https?:\/\/192\.168\.\d{1,3}\.\d{1,3}(:\d+)?$/,
    /^https?:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$/,
    /^https?:\/\/172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}(:\d+)?$/,
];

const envOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

const allowedOrigins = [...devOrigins, ...envOrigins];

const corsOptions = {
    origin: (origin, callback) => callback(null, true),
    credentials: true,
    optionsSuccessStatus: 200,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
};

const corsMiddleware = cors(corsOptions);

export default corsMiddleware;