/**
 * ============================================
 * DATABASE CONFIGURATION — MySQL / MariaDB
 * ============================================
 * Conexión real a MySQL/MariaDB mediante el driver mysql2.
 * Expone `promisePool` con la misma interfaz que usan los modelos:
 *   - promisePool.query(sql, params) → [rows, fields]
 *   - promisePool.getConnection() → conexión con query/execute/
 *     beginTransaction/commit/rollback/release
 *
 * También incluye initDatabase() que crea el schema y pobla datos demo
 * la primera vez (si la base está vacía).
 */

import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'ADMIN',
    password: process.env.DB_PASSWORD || 'J-Admin-Crfenix123',
    database: process.env.DB_NAME || 'erp_colegio_demo',
    waitForConnections: true,
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '10', 10),
    queueLimit: 0,
    decimalNumbers: true,
    charset: 'utf8mb4',
    timezone: 'local',
};

// Crear pool de conexiones (promesas)
const pool = mysql.createPool(dbConfig);
const promisePool = pool;

/* ------------------------------------------------------------------ */
/* SCHEMA (MySQL nativo)                                               */
/* ------------------------------------------------------------------ */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sucursales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    zona VARCHAR(100) NOT NULL,
    direccion VARCHAR(255),
    telefono VARCHAR(20),
    email VARCHAR(100),
    horario_apertura VARCHAR(10) DEFAULT '07:00',
    horario_cierre VARCHAR(10) DEFAULT '15:00',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    nombres VARCHAR(100),
    apellidos VARCHAR(100),
    rol ENUM('SUPER_ADMIN','ADMIN','DIRECTOR','COORDINADOR','SECRETARIA','DOCENTE','ESTUDIANTE','PADRE') DEFAULT 'ADMIN',
    foto_url VARCHAR(255),
    ultimo_login DATETIME,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS grados (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    nivel VARCHAR(50),
    orden INT DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS secciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    letra VARCHAR(5) NOT NULL,
    grado_id INT,
    capacidad_maxima INT DEFAULT 30,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (grado_id) REFERENCES grados(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS estudiantes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    fecha_nacimiento DATE NOT NULL,
    genero ENUM('M','F','O'),
    tipo_documento VARCHAR(20) DEFAULT 'DNI',
    numero_documento VARCHAR(20) UNIQUE NOT NULL,
    direccion VARCHAR(255),
    telefono VARCHAR(20),
    email VARCHAR(100),
    foto_url TEXT,
    fecha_ingreso DATE,
    estado ENUM('ACTIVO','INACTIVO','RETIRADO','SUSPENDIDO') DEFAULT 'ACTIVO',
    grado_id INT,
    seccion_id INT,
    lugar_nacimiento VARCHAR(150),
    nacionalidad VARCHAR(80) DEFAULT 'Peruana',
    idioma_domicilio VARCHAR(50),
    padre_nombre VARCHAR(120),
    padre_apellidos VARCHAR(120),
    padre_telefono VARCHAR(20),
    padre_email VARCHAR(100),
    padre_ocupacion VARCHAR(100),
    madre_nombre VARCHAR(120),
    madre_apellidos VARCHAR(120),
    madre_telefono VARCHAR(20),
    madre_email VARCHAR(100),
    madre_ocupacion VARCHAR(100),
    encargado_nombre VARCHAR(120),
    encargado_apellidos VARCHAR(120),
    encargado_parentesco VARCHAR(50),
    encargado_telefono VARCHAR(20),
    encargado_email VARCHAR(100),
    encargado_direccion VARCHAR(255),
    encargado_ocupacion VARCHAR(100),
    encargado_documento_tipo VARCHAR(20),
    encargado_documento_numero VARCHAR(30),
    encargado_foto_frontal TEXT,
    encargado_foto_posterior TEXT,
    sucursal_id INT,
    observaciones_generales TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (grado_id) REFERENCES grados(id) ON DELETE SET NULL,
    FOREIGN KEY (seccion_id) REFERENCES secciones(id) ON DELETE SET NULL,
    FOREIGN KEY (sucursal_id) REFERENCES sucursales(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS docentes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    fecha_nacimiento DATE,
    tipo_documento VARCHAR(20) DEFAULT 'DNI',
    numero_documento VARCHAR(20) UNIQUE NOT NULL,
    direccion VARCHAR(255),
    telefono VARCHAR(20),
    email VARCHAR(100),
    foto_url TEXT,
    especialidad VARCHAR(100),
    fecha_ingreso DATE,
    estado ENUM('ACTIVO','INACTIVO','LICENCIA','RETIRADO') DEFAULT 'ACTIVO',
    sucursal_id INT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sucursal_id) REFERENCES sucursales(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cursos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    horas_semanales INT DEFAULT 4,
    grado_id INT,
    docente_id INT,
    sucursal_id INT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (grado_id) REFERENCES grados(id) ON DELETE SET NULL,
    FOREIGN KEY (docente_id) REFERENCES docentes(id) ON DELETE SET NULL,
    FOREIGN KEY (sucursal_id) REFERENCES sucursales(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS evaluaciones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    curso_id INT,
    tipo ENUM('EXAMEN','PRACTICA','PROYECTO','TAREA','LABORATORIO') DEFAULT 'PRACTICA',
    ponderacion DECIMAL(5,2) DEFAULT 1.00,
    puntaje_maximo DECIMAL(5,2) DEFAULT 20.00,
    fecha_publicacion DATE,
    fecha_cierre DATE,
    estado ENUM('BORRADOR','PROGRAMADA','PUBLICADA','CALIFICADA','CERRADA','PENDIENTE') DEFAULT 'PENDIENTE',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (curso_id) REFERENCES cursos(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id INT,
    evaluacion_id INT,
    nota DECIMAL(5,2),
    nota_letra VARCHAR(5),
    comentario TEXT,
    estado ENUM('REGISTRADA','MODIFICADA','ANULADA') DEFAULT 'REGISTRADA',
    publicado BOOLEAN DEFAULT FALSE,
    fecha_publicacion DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE,
    FOREIGN KEY (evaluacion_id) REFERENCES evaluaciones(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS asistencias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id INT,
    curso_id INT,
    fecha DATE NOT NULL,
    tipo ENUM('P','F','FI','FJ','T','O','U','E') DEFAULT 'P',
    justificacion TEXT,
    observaciones TEXT,
    registrado_por INT,
    fecha_hora DATETIME,
    bloqueado BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE,
    FOREIGN KEY (curso_id) REFERENCES cursos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS horarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id INT NOT NULL,
    curso_id INT,
    dia_semana VARCHAR(15) NOT NULL,
    hora_inicio VARCHAR(10) NOT NULL,
    hora_fin VARCHAR(10) NOT NULL,
    aula VARCHAR(50),
    docente_nombre VARCHAR(150),
    observaciones TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE,
    FOREIGN KEY (curso_id) REFERENCES cursos(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS horarios_generales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sucursal_id INT,
    grado_id INT,
    seccion_id INT,
    curso_id INT,
    docente_id INT,
    dia_semana ENUM('LUNES','MARTES','MIERCOLES','JUEVES','VIERNES') NOT NULL,
    hora_inicio VARCHAR(10) NOT NULL,
    hora_fin VARCHAR(10) NOT NULL,
    aula VARCHAR(50),
    materia VARCHAR(100),
    observaciones TEXT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sucursal_id) REFERENCES sucursales(id) ON DELETE SET NULL,
    FOREIGN KEY (grado_id) REFERENCES grados(id) ON DELETE SET NULL,
    FOREIGN KEY (seccion_id) REFERENCES secciones(id) ON DELETE SET NULL,
    FOREIGN KEY (curso_id) REFERENCES cursos(id) ON DELETE SET NULL,
    FOREIGN KEY (docente_id) REFERENCES docentes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pensiones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id INT,
    mes VARCHAR(20) NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    fecha_vencimiento DATE,
    estado ENUM('PENDIENTE','PAGADA','VENCIDA','ANULADA','PARCIAL') DEFAULT 'PENDIENTE',
    observaciones TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cuotas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pension_id INT,
    numero_cuota INT NOT NULL,
    fecha_vencimiento DATE NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    mora DECIMAL(10,2) DEFAULT 0,
    monto_pagado DECIMAL(10,2) DEFAULT 0,
    saldo_pendiente DECIMAL(10,2) DEFAULT 0,
    estado ENUM('PENDIENTE','PAGADA','PARCIAL','VENCIDA') DEFAULT 'PENDIENTE',
    fecha_pago DATE,
    comprobante_pago VARCHAR(100),
    metodo_pago VARCHAR(50),
    observaciones TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (pension_id) REFERENCES pensiones(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pagos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id INT,
    cuota_id INT,
    fecha_pago DATE NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    tipo_pago ENUM('PENSION','MATRICULA','OTROS') DEFAULT 'PENSION',
    medio_pago ENUM('EFECTIVO','TARJETA','TRANSFERENCIA','CHEQUE','OTROS') DEFAULT 'EFECTIVO',
    referencia VARCHAR(100),
    estado ENUM('COMPLETADO','PENDIENTE','ANULADO') DEFAULT 'COMPLETADO',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE,
    FOREIGN KEY (cuota_id) REFERENCES cuotas(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fichas_medicas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    estudiante_id INT NOT NULL UNIQUE,
    tipo_sangre VARCHAR(10),
    alergias TEXT,
    condiciones_medicas TEXT,
    medicamentos_actuales TEXT,
    discapacidades TEXT,
    contacto_emergencia_nombre VARCHAR(100),
    contacto_emergencia_telefono VARCHAR(20),
    contacto_emergencia_relacion VARCHAR(50),
    seguro_medico VARCHAR(100),
    numero_poliza VARCHAR(50),
    medico_tratante VARCHAR(100),
    telefono_medico VARCHAR(20),
    observaciones TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auditoria (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    modulo VARCHAR(100) NOT NULL,
    accion VARCHAR(100) NOT NULL,
    tabla_afectada VARCHAR(100),
    id_registro INT,
    datos_anteriores TEXT,
    datos_nuevos TEXT,
    descripcion TEXT,
    fecha_evento TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

/* ------------------------------------------------------------------ */
/* SEED DATA                                                           */
/* ------------------------------------------------------------------ */

async function seedDatabase(connection) {
    const hash = (pw) => bcrypt.hashSync(pw, 10);
    const pwAdmin = hash('Admin123!');
    const pwDirector = hash('Director123!');
    const pwDocente = hash('Docente123!');
    const pwEstudiante = hash('Estudiante123!');

    // ---------- SUCURSALES ----------
    const sucursales = [
        [1, 'New Direction Academy', 'Kissimmee', '1234 W Oak St, Kissimmee, FL 34741', '407-555-0101', 'kissimmee@newdirection.edu', '07:00', '15:00', 1],
        [2, 'New Direction Academy', 'Orlando', '5678 E Pine St, Orlando, FL 32801', '407-555-0102', 'orlando@newdirection.edu', '08:00', '16:00', 1],
    ];
    for (const s of sucursales) {
        await connection.query(
            `INSERT INTO sucursales (id, nombre, zona, direccion, telefono, email, horario_apertura, horario_cierre, activo)
             VALUES (?,?,?,?,?,?,?,?,?)`,
            s
        );
    }

    // ---------- USUARIOS ----------
    const usuarios = [
        [1, 'superadmin', 'superadmin@academix.com', pwAdmin, 'Super', 'Admin', 'SUPER_ADMIN', 1],
        [2, 'admin', 'admin@academix.com', pwAdmin, 'Administrador', 'Sistema', 'ADMIN', 1],
        [3, 'director', 'director@academix.com', pwDirector, 'Carlos', 'Mendoza', 'DIRECTOR', 1],
        [4, 'coordinador', 'coordinador@academix.com', pwAdmin, 'Laura', 'Fernandez', 'COORDINADOR', 1],
        [5, 'secretaria', 'secretaria@academix.com', pwAdmin, 'Marta', 'Suarez', 'SECRETARIA', 1],
        [6, 'docente', 'docente@academix.com', pwDocente, 'Jorge Luis', 'Gomez', 'DOCENTE', 1],
        [7, 'docente2', 'docente2@academix.com', pwDocente, 'Ana Maria', 'Martinez', 'DOCENTE', 1],
        [8, 'estudiante', 'estudiante@academix.com', pwEstudiante, 'Carlos Andres', 'Perez Gomez', 'ESTUDIANTE', 1],
    ];
    for (const u of usuarios) {
        await connection.query(
            `INSERT INTO usuarios (id, username, email, password, nombres, apellidos, rol, activo)
             VALUES (?,?,?,?,?,?,?,?)`,
            u
        );
    }

    // ---------- GRADOS ----------
    const grados = [
        [1, '1P', '1° Primaria', 'Primaria', 1, 1],
        [2, '2P', '2° Primaria', 'Primaria', 2, 1],
        [3, '3P', '3° Primaria', 'Primaria', 3, 1],
        [4, '4P', '4° Primaria', 'Primaria', 4, 1],
        [5, '5P', '5° Primaria', 'Primaria', 5, 1],
        [6, '6P', '6° Primaria', 'Primaria', 6, 1],
        [7, '1S', '1° Secundaria', 'Secundaria', 7, 1],
        [8, '2S', '2° Secundaria', 'Secundaria', 8, 1],
        [9, '3S', '3° Secundaria', 'Secundaria', 9, 1],
        [10, '4S', '4° Secundaria', 'Secundaria', 10, 1],
        [11, '5S', '5° Secundaria', 'Secundaria', 11, 1],
    ];
    for (const g of grados) {
        await connection.query(
            `INSERT INTO grados (id, codigo, nombre, nivel, orden, activo) VALUES (?,?,?,?,?,?)`,
            g
        );
    }

    // ---------- SECCIONES ----------
    const secciones = [
        [1, '7-A', '1° Secundaria A', 'A', 7, 30, 1],
        [2, '7-B', '1° Secundaria B', 'B', 7, 30, 1],
        [3, '8-A', '2° Secundaria A', 'A', 8, 30, 1],
        [4, '8-B', '2° Secundaria B', 'B', 8, 30, 1],
        [5, '9-A', '3° Secundaria A', 'A', 9, 30, 1],
        [6, '9-B', '3° Secundaria B', 'B', 9, 30, 1],
        [7, '10-A', '4° Secundaria A', 'A', 10, 30, 1],
        [8, '11-A', '5° Secundaria A', 'A', 11, 30, 1],
    ];
    for (const s of secciones) {
        await connection.query(
            `INSERT INTO secciones (id, codigo, nombre, letra, grado_id, capacidad_maxima, activo) VALUES (?,?,?,?,?,?,?)`,
            s
        );
    }

    // ---------- DOCENTES ----------
    const docentes = [
        [1, 'DOC001', 'Jorge Luis', 'Gomez', '1985-04-12', 'DNI', '40123456', 'Av. Lima 123', '987654321', 'jorge.gomez@academix.edu', null, 'Matemáticas', '2018-03-01', 'ACTIVO', 1],
        [2, 'DOC002', 'Ana Maria', 'Martinez', '1990-07-22', 'DNI', '40123457', 'Av. Lima 456', '987654322', 'ana.martinez@academix.edu', null, 'Historia', '2019-03-01', 'ACTIVO', 1],
        [3, 'DOC003', 'Carlos', 'Vargas', '1982-11-03', 'DNI', '40123458', 'Av. Lima 789', '987654323', 'carlos.vargas@academix.edu', null, 'Ciencias', '2020-03-01', 'ACTIVO', 1],
        [4, 'DOC004', 'Sofia', 'Reyes', '1988-09-15', 'DNI', '40123459', 'Av. Lima 101', '987654324', 'sofia.reyes@academix.edu', null, 'Lenguaje', '2021-03-01', 'ACTIVO', 1],
        [5, 'DOC005', 'Miguel', 'Torres', '1979-06-30', 'DNI', '40123460', 'Av. Lima 202', '987654325', 'miguel.torres@academix.edu', null, 'Educación Física', '2015-03-01', 'ACTIVO', 1],
        [6, 'DOC006', 'Patricia', 'Diaz', '1991-02-18', 'DNI', '40123461', 'Av. Lima 303', '987654326', 'patricia.diaz@academix.edu', null, 'Inglés', '2022-03-01', 'ACTIVO', 1],
        [7, 'DOC007', 'Roberto', 'Castillo', '1984-12-05', 'DNI', '40123462', 'Av. Lima 404', '987654327', 'roberto.castillo@academix.edu', null, 'Geografía', '2017-03-01', 'INACTIVO', 1],
    ];
    for (const d of docentes) {
        await connection.query(
            `INSERT INTO docentes (id, codigo, nombres, apellidos, fecha_nacimiento, tipo_documento, numero_documento, direccion, telefono, email, foto_url, especialidad, fecha_ingreso, estado, activo)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            d
        );
    }

    // ---------- ESTUDIANTES ----------
    const estBase = [
        [1, 'EST-2024-0001', 'Carlos Andrés', 'Perez Gomez', '2011-05-14', 'M', 'DNI', '70123456', 'Av. Sol 123', '987111111', 'carlos.perez@student.com', '2024-03-01', 'ACTIVO', 9, 5],
        [2, 'EST-2024-0002', 'Maria Fernanda', 'Lopez Silva', '2011-08-22', 'F', 'DNI', '70123457', 'Av. Sol 456', '987111112', 'maria.lopez@student.com', '2024-03-01', 'ACTIVO', 9, 5],
        [3, 'EST-2024-0003', 'Juan Diego', 'Garcia Torres', '2010-02-10', 'M', 'DNI', '70123458', 'Av. Sol 789', '987111113', 'juan.garcia@student.com', '2023-03-01', 'ACTIVO', 10, 7],
        [4, 'EST-2024-0004', 'Lucia', 'Ramirez Paz', '2013-11-05', 'F', 'DNI', '70123459', 'Av. Sol 101', '987111114', 'lucia.ramirez@student.com', '2025-03-01', 'INACTIVO', 7, 1],
        [5, 'EST-2024-0005', 'Pedro', 'Castillo Ruiz', '2009-07-30', 'M', 'DNI', '70123460', 'Av. Sol 202', '987111115', 'pedro.castillo@student.com', '2022-03-01', 'ACTIVO', 11, 8],
        [6, 'EST-2024-0006', 'Ana Sofia', 'Vargas Diaz', '2012-04-18', 'F', 'DNI', '70123461', 'Av. Sol 303', '987111116', 'ana.vargas@student.com', '2024-03-01', 'ACTIVO', 8, 3],
        [7, 'EST-2024-0007', 'Luis', 'Mendoza Castro', '2011-09-12', 'M', 'DNI', '70123462', 'Av. Sol 404', '987111117', 'luis.mendoza@student.com', '2024-03-01', 'RETIRADO', 9, 6],
        [8, 'EST-2024-0008', 'Camila', 'Rojas Peña', '2010-12-25', 'F', 'DNI', '70123463', 'Av. Sol 505', '987111118', 'camila.rojas@student.com', '2023-03-01', 'ACTIVO', 10, 7],
        [9, 'EST-2024-0009', 'Diego', 'Flores Quispe', '2011-01-19', 'M', 'DNI', '70123464', 'Av. Sol 606', '987111119', 'diego.flores@student.com', '2024-03-01', 'ACTIVO', 9, 5],
        [10, 'EST-2024-0010', 'Valeria', 'Cruz Salazar', '2012-03-08', 'F', 'DNI', '70123465', 'Av. Sol 707', '987111120', 'valeria.cruz@student.com', '2024-03-01', 'ACTIVO', 8, 3],
        [11, 'EST-2024-0011', 'Mateo', 'Aguilar Rios', '2011-06-27', 'M', 'DNI', '70123466', 'Av. Sol 808', '987111121', 'mateo.aguilar@student.com', '2024-03-01', 'ACTIVO', 9, 5],
        [12, 'EST-2024-0012', 'Sofia', 'Mendoza Lara', '2010-10-14', 'F', 'DNI', '70123467', 'Av. Sol 909', '987111122', 'sofia.mendoza@student.com', '2023-03-01', 'ACTIVO', 10, 7],
    ];
    for (const e of estBase) {
        await connection.query(
            `INSERT INTO estudiantes (id, codigo, nombres, apellidos, fecha_nacimiento, genero, tipo_documento, numero_documento, direccion, telefono, email, fecha_ingreso, estado, grado_id, seccion_id, activo)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`,
            e
        );
    }

    // ---------- INFO FAMILIAR / ENCARGADO ----------
    const estFamilia = [
        [1, 'Lima', 'Peruana', 'Español', 'Jorge Luis', 'Perez Soto', '987100001', 'jorge.perez@email.com', 'Ingeniero Civil', 'Maria Elena', 'Gomez Rios', '987100002', 'maria.gomez@email.com', 'Enfermera', 'Jorge Luis', 'Perez Soto', 'Padre', '987100001', 'jorge.perez@email.com', 'Av. Sol 123', 'Ingeniero Civil', 'DNI', '45123456'],
        [2, 'Arequipa', 'Peruana', 'Español', 'Carlos Alberto', 'Lopez Mendez', '987100003', 'carlos.lopez@email.com', 'Comerciante', 'Sofia Carmen', 'Silva Torres', '987100004', 'sofia.silva@email.com', 'Docente', 'Sofia Carmen', 'Silva Torres', 'Madre', '987100004', 'sofia.silva@email.com', 'Av. Sol 456', 'Docente', 'DNI', '45123457'],
        [3, 'Cusco', 'Peruana', 'Español', 'Roberto', 'Garcia Vega', '987100005', 'roberto.garcia@email.com', 'Agricultor', 'Patricia', 'Torres Luna', '987100006', 'patricia.torres@email.com', 'Ama de casa', 'Roberto', 'Garcia Vega', 'Padre', '987100005', 'roberto.garcia@email.com', 'Av. Sol 789', 'Agricultor', 'DNI', '45123458'],
        [4, 'Lima', 'Peruana', 'Español', 'Fernando', 'Ramirez Diaz', '987100007', 'fernando.ramirez@email.com', 'Contador', 'Lucia', 'Paz Mendoza', '987100008', 'lucia.paz@email.com', 'Arquitecta', 'Lucia', 'Paz Mendoza', 'Madre', '987100008', 'lucia.paz@email.com', 'Av. Sol 101', 'Arquitecta', 'DNI', '45123459'],
        [5, 'Piura', 'Peruana', 'Español', 'Manuel', 'Castillo Vega', '987100009', 'manuel.castillo@email.com', 'Mecánico', 'Rosa', 'Ruiz Flores', '987100010', 'rosa.ruiz@email.com', 'Estilista', 'Manuel', 'Castillo Vega', 'Padre', '987100009', 'manuel.castillo@email.com', 'Av. Sol 202', 'Mecánico', 'DNI', '45123460'],
        [6, 'Lima', 'Peruana', 'Español', 'Diego', 'Vargas Salazar', '987100011', 'diego.vargas@email.com', 'Policía', 'Carmen', 'Diaz Paredes', '987100012', 'carmen.diaz@email.com', 'Recepcionista', 'Carmen', 'Diaz Paredes', 'Madre', '987100012', 'carmen.diaz@email.com', 'Av. Sol 303', 'Recepcionista', 'DNI', '45123461'],
        [7, 'Trujillo', 'Peruana', 'Español', 'Hugo', 'Mendoza Rios', '987100013', 'hugo.mendoza@email.com', 'Electricista', 'Ana', 'Castro Vera', '987100014', 'ana.castro@email.com', 'Cocinera', 'Hugo', 'Mendoza Rios', 'Padre', '987100013', 'hugo.mendoza@email.com', 'Av. Sol 404', 'Electricista', 'DNI', '45123462'],
        [8, 'Lima', 'Peruana', 'Español', 'Raul', 'Rojas Cortez', '987100015', 'raul.rojas@email.com', 'Administrador', 'Teresa', 'Peña Solis', '987100016', 'teresa.pena@email.com', 'Contadora', 'Teresa', 'Peña Solis', 'Madre', '987100016', 'teresa.pena@email.com', 'Av. Sol 505', 'Contadora', 'DNI', '45123463'],
        [9, 'Chiclayo', 'Peruana', 'Español', 'Jose', 'Flores Quispe', '987100017', 'jose.flores@email.com', 'Carpintero', 'Elena', 'Quispe Marquez', '987100018', 'elena.quispe@email.com', 'Modista', 'Jose', 'Flores Quispe', 'Padre', '987100017', 'jose.flores@email.com', 'Av. Sol 606', 'Carpintero', 'DNI', '45123464'],
        [10, 'Lima', 'Peruana', 'Español', 'Miguel', 'Cruz Herrera', '987100019', 'miguel.cruz@email.com', 'Chofer', 'Patricia', 'Salazar Ortiz', '987100020', 'patricia.salazar@email.com', 'Enfermera', 'Patricia', 'Salazar Ortiz', 'Madre', '987100020', 'patricia.salazar@email.com', 'Av. Sol 707', 'Enfermera', 'DNI', '45123465'],
        [11, 'Ica', 'Peruana', 'Español', 'Walter', 'Aguilar Diaz', '987100021', 'walter.aguilar@email.com', 'Agricultor', 'Juana', 'Rios Cisneros', '987100022', 'juana.rios@email.com', 'Comerciante', 'Walter', 'Aguilar Diaz', 'Padre', '987100021', 'walter.aguilar@email.com', 'Av. Sol 808', 'Agricultor', 'DNI', '45123466'],
        [12, 'Lima', 'Peruana', 'Español', 'Carlos', 'Mendoza Paredes', '987100023', 'carlos.mendoza@email.com', 'Ingeniero', 'Rosa', 'Lara Vega', '987100024', 'rosa.lara@email.com', 'Docente', 'Rosa', 'Lara Vega', 'Madre', '987100024', 'rosa.lara@email.com', 'Av. Sol 909', 'Docente', 'DNI', '45123467'],
    ];
    for (const f of estFamilia) {
        await connection.query(
            `UPDATE estudiantes SET
                lugar_nacimiento=?, nacionalidad=?, idioma_domicilio=?,
                padre_nombre=?, padre_apellidos=?, padre_telefono=?, padre_email=?, padre_ocupacion=?,
                madre_nombre=?, madre_apellidos=?, madre_telefono=?, madre_email=?, madre_ocupacion=?,
                encargado_nombre=?, encargado_apellidos=?, encargado_parentesco=?,
                encargado_telefono=?, encargado_email=?, encargado_direccion=?,
                encargado_ocupacion=?, encargado_documento_tipo=?, encargado_documento_numero=?
             WHERE id=?`,
            [...f.slice(1), f[0]]
        );
    }

    // ---------- CURSOS ----------
    const cursos = [
        [1, 'CUR001', 'Álgebra', 'Fundamentos de álgebra', 4, 9, 1, 1],
        [2, 'CUR002', 'Historia Universal', 'Historia del mundo', 3, 9, 2, 1],
        [3, 'CUR003', 'Biología', 'Estudio de los seres vivos', 4, 10, 3, 1],
        [4, 'CUR004', 'Literatura', 'Análisis literario', 5, 11, 4, 1],
        [5, 'CUR005', 'Geometría', 'Figuras y cuerpos geométricos', 4, 7, 1, 1],
        [6, 'CUR006', 'Educación Física', 'Desarrollo físico', 2, 8, 5, 1],
        [7, 'CUR007', 'Inglés', 'Idioma inglés básico', 3, 9, 6, 1],
        [8, 'CUR008', 'Geografía', 'Geografía del Perú', 3, 10, 7, 1],
    ];
    for (const c of cursos) {
        await connection.query(
            `INSERT INTO cursos (id, codigo, nombre, descripcion, horas_semanales, grado_id, docente_id, activo) VALUES (?,?,?,?,?,?,?,?)`,
            c
        );
    }

    // ---------- EVALUACIONES ----------
    const evaluaciones = [
        [1, 'EV001', 'Examen Parcial 1', 'Examen del primer bimestre', 1, 'EXAMEN', 30, 20, '2024-04-15', '2024-04-20', 'PUBLICADA', 1],
        [2, 'EV002', 'Práctica 1', 'Práctica calificada de álgebra', 1, 'PRACTICA', 10, 20, '2024-04-10', null, 'CALIFICADA', 1],
        [3, 'EV003', 'Examen de Historia', 'Evaluación de historia universal', 2, 'EXAMEN', 30, 20, '2024-05-01', '2024-05-05', 'PUBLICADA', 1],
        [4, 'EV004', 'Proyecto Final Biología', 'Proyecto integrador', 3, 'PROYECTO', 40, 20, '2024-06-15', '2024-06-30', 'PROGRAMADA', 1],
        [5, 'EV005', 'Ensayo Literatura', 'Análisis de obra', 4, 'EXAMEN', 25, 20, '2024-05-20', '2024-05-25', 'BORRADOR', 1],
    ];
    for (const e of evaluaciones) {
        await connection.query(
            `INSERT INTO evaluaciones (id, codigo, nombre, descripcion, curso_id, tipo, ponderacion, puntaje_maximo, fecha_publicacion, fecha_cierre, estado, activo)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
            e
        );
    }

    // ---------- NOTAS ----------
    const notasData = [
        [1, 1, 16, 'B', 'REGISTRADA'],
        [2, 1, 18, 'A', 'REGISTRADA'],
        [9, 1, 14, 'C', 'REGISTRADA'],
        [11, 1, 11, 'D', 'REGISTRADA'],
        [1, 2, 17, 'A', 'REGISTRADA'],
        [2, 2, 19, 'A', 'REGISTRADA'],
        [9, 2, 15, 'B', 'REGISTRADA'],
        [1, 3, 13, 'C', 'REGISTRADA'],
        [2, 3, 16, 'B', 'REGISTRADA'],
        [3, 3, 12, 'C', 'REGISTRADA'],
        [3, 4, 15, 'B', 'REGISTRADA'],
        [8, 4, 17, 'A', 'REGISTRADA'],
        [12, 4, 14, 'C', 'REGISTRADA'],
    ];
    let notaId = 1;
    for (const n of notasData) {
        await connection.query(
            `INSERT INTO notas (id, estudiante_id, evaluacion_id, nota, nota_letra, estado, publicado)
             VALUES (?,?,?,?,?,?,1)`,
            [notaId++, n[0], n[1], n[2], n[3], n[4]]
        );
    }

    // ---------- ASISTENCIAS ----------
    const today = new Date();
    const fmt = (d) => d.toISOString().split('T')[0];
    const dayAgo = new Date(today.getTime() - 86400000);
    const twoDaysAgo = new Date(today.getTime() - 86400000 * 2);
    const asistencias = [
        [1, 1, fmt(today), 'P', null, null],
        [2, 1, fmt(today), 'FI', null, null],
        [9, 1, fmt(today), 'T', 'Llegó tarde', null],
        [11, 1, fmt(today), 'FJ', null, 'Cita médica'],
        [1, 2, fmt(dayAgo), 'P', null, null],
        [2, 2, fmt(dayAgo), 'P', null, null],
        [3, 3, fmt(dayAgo), 'T', 'Problemas de transporte', null],
        [5, 4, fmt(twoDaysAgo), 'P', null, null],
        [6, 6, fmt(twoDaysAgo), 'FI', null, null],
        [8, 3, fmt(twoDaysAgo), 'P', null, null],
        [12, 4, fmt(twoDaysAgo), 'FJ', null, 'Viaje familiar'],
        [10, 7, fmt(today), 'P', null, null],
        [4, 5, fmt(dayAgo), 'P', null, null],
    ];
    let asisId = 1;
    for (const a of asistencias) {
        await connection.query(
            `INSERT INTO asistencias (id, estudiante_id, curso_id, fecha, tipo, observaciones, justificacion)
             VALUES (?,?,?,?,?,?,?)`,
            [asisId++, a[0], a[1], a[2], a[3], a[4], a[5]]
        );
    }

    // ---------- HORARIOS ----------
    const horarios = [
        [1, 1, 1, 'LUNES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [2, 1, 2, 'LUNES', '09:00', '10:00', 'A-101', 'Ana Martinez', ''],
        [3, 1, 3, 'LUNES', '10:00', '11:00', 'A-102', 'Carlos Vargas', ''],
        [4, 1, 1, 'MARTES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [5, 1, 6, 'MARTES', '09:00', '10:00', 'A-103', 'Miguel Torres', ''],
        [6, 1, 1, 'MIERCOLES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [7, 1, 3, 'MIERCOLES', '10:00', '11:00', 'A-102', 'Carlos Vargas', ''],
        [8, 1, 1, 'JUEVES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [9, 1, 6, 'JUEVES', '09:00', '10:00', 'A-103', 'Miguel Torres', ''],
        [10, 1, 1, 'VIERNES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [11, 1, 2, 'VIERNES', '10:00', '11:00', 'A-102', 'Ana Martinez', ''],
        [12, 2, 1, 'LUNES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [13, 2, 6, 'MARTES', '09:00', '10:00', 'A-103', 'Miguel Torres', ''],
        [14, 2, 3, 'MIERCOLES', '10:00', '11:00', 'A-102', 'Carlos Vargas', ''],
        [15, 2, 1, 'VIERNES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
    ];
    for (const h of horarios) {
        await connection.query(
            `INSERT INTO horarios (id, estudiante_id, curso_id, dia_semana, hora_inicio, hora_fin, aula, docente_nombre, observaciones, activo)
             VALUES (?,?,?,?,?,?,?,?,?,1)`,
            h
        );
    }

    // ---------- HORARIOS GENERALES (Mon-Fri, per sucursal + grado) ----------
    const horariosGenerales = [
        // Sucursal 1 (Kissimmee), Grado 9
        [1, 1, 9, null, 1, 1, 'LUNES', '08:00', '09:00', 'A-101', 'Álgebra', ''],
        [2, 1, 9, null, 2, 2, 'LUNES', '09:00', '10:00', 'A-101', 'Historia Universal', ''],
        [3, 1, 9, null, 3, 3, 'LUNES', '10:00', '11:00', 'A-102', 'Biología', ''],
        [4, 1, 9, null, 7, 6, 'LUNES', '11:00', '12:00', 'A-104', 'Inglés', ''],
        [5, 1, 9, null, 1, 1, 'MARTES', '08:00', '09:00', 'A-101', 'Álgebra', ''],
        [6, 1, 9, null, 6, 5, 'MARTES', '09:00', '10:00', 'A-103', 'Educación Física', ''],
        [7, 1, 9, null, 4, 4, 'MARTES', '10:00', '11:00', 'A-105', 'Literatura', ''],
        [8, 1, 9, null, 1, 1, 'MIERCOLES', '08:00', '09:00', 'A-101', 'Álgebra', ''],
        [9, 1, 9, null, 3, 3, 'MIERCOLES', '10:00', '11:00', 'A-102', 'Biología', ''],
        [10, 1, 9, null, 8, 7, 'MIERCOLES', '11:00', '12:00', 'A-106', 'Geografía', ''],
        [11, 1, 9, null, 1, 1, 'JUEVES', '08:00', '09:00', 'A-101', 'Álgebra', ''],
        [12, 1, 9, null, 6, 5, 'JUEVES', '09:00', '10:00', 'A-103', 'Educación Física', ''],
        [13, 1, 9, null, 2, 2, 'JUEVES', '10:00', '11:00', 'A-101', 'Historia Universal', ''],
        [14, 1, 9, null, 1, 1, 'VIERNES', '08:00', '09:00', 'A-101', 'Álgebra', ''],
        [15, 1, 9, null, 4, 4, 'VIERNES', '10:00', '11:00', 'A-102', 'Literatura', ''],
        // Sucursal 2 (Orlando), Grado 9 — different times
        [16, 2, 9, null, 1, 1, 'LUNES', '09:00', '10:00', 'B-101', 'Álgebra', ''],
        [17, 2, 9, null, 2, 2, 'LUNES', '10:00', '11:00', 'B-101', 'Historia Universal', ''],
        [18, 2, 9, null, 3, 3, 'LUNES', '11:00', '12:00', 'B-102', 'Biología', ''],
        [19, 2, 9, null, 7, 6, 'MARTES', '09:00', '10:00', 'B-104', 'Inglés', ''],
        [20, 2, 9, null, 4, 4, 'MARTES', '10:00', '11:00', 'B-105', 'Literatura', ''],
        [21, 2, 9, null, 6, 5, 'MIERCOLES', '09:00', '10:00', 'B-103', 'Educación Física', ''],
        [22, 2, 9, null, 1, 1, 'JUEVES', '09:00', '10:00', 'B-101', 'Álgebra', ''],
        [23, 2, 9, null, 8, 7, 'JUEVES', '10:00', '11:00', 'B-106', 'Geografía', ''],
        [24, 2, 9, null, 3, 3, 'VIERNES', '09:00', '10:00', 'B-102', 'Biología', ''],
        [25, 2, 9, null, 7, 6, 'VIERNES', '10:00', '11:00', 'B-104', 'Inglés', ''],
    ];
    for (const hg of horariosGenerales) {
        await connection.query(
            `INSERT INTO horarios_generales (id, sucursal_id, grado_id, seccion_id, curso_id, docente_id, dia_semana, hora_inicio, hora_fin, aula, materia, observaciones, activo)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`,
            hg
        );
    }

    // ---------- PENSIONES + CUOTAS + PAGOS ----------
    const activeEstudiantes = [1, 2, 3, 5, 6, 8, 9, 10, 11, 12];
    const montoTotal = 1000;
    const nCuotas = 10;
    const montoCuota = montoTotal / nCuotas;
    let pensionId = 1;
    let cuotaId = 1;
    let pagoId = 1;
    const currentYear = new Date().getFullYear();
    const venc = `${currentYear}-03-10`;

    for (let idx = 0; idx < activeEstudiantes.length; idx++) {
        const estId = activeEstudiantes[idx];
        const estadoPension = idx % 4 === 0 ? 'PAGADA' : idx % 3 === 0 ? 'VENCIDA' : 'PENDIENTE';
        await connection.query(
            `INSERT INTO pensiones (id, estudiante_id, mes, monto, fecha_vencimiento, estado, observaciones)
             VALUES (?,?,?,?,?,?,?)`,
            [pensionId, estId, `${currentYear}-03-01`, montoTotal, venc, estadoPension, 'Pensión ' + currentYear]
        );

        for (let i = 0; i < nCuotas; i++) {
            const fv = new Date(currentYear, 2 + i, 10);
            const fvStr = fv.toISOString().split('T')[0];
            const isLast = i === nCuotas - 1;
            const monto = isLast ? montoTotal - montoCuota * (nCuotas - 1) : montoCuota;
            const pagada = estadoPension === 'PAGADA' ? true : i < (idx % 3);
            const montoPagado = pagada ? monto : 0;
            const saldo = pagada ? 0 : monto;
            const cuotaEstado = pagada ? 'PAGADA' : 'PENDIENTE';
            const fechaPago = pagada ? fvStr : null;
            await connection.query(
                `INSERT INTO cuotas (id, pension_id, numero_cuota, fecha_vencimiento, monto, mora, monto_pagado, saldo_pendiente, estado, fecha_pago, comprobante_pago, metodo_pago, observaciones)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
                [cuotaId, pensionId, i + 1, fvStr, monto, 0, montoPagado, saldo, cuotaEstado, fechaPago, pagada ? `REC-${String(pagoId).padStart(4, '0')}` : null, pagada ? 'EFECTIVO' : null, `Cuota ${i + 1}`]
            );

            if (pagada) {
                await connection.query(
                    `INSERT INTO pagos (id, estudiante_id, cuota_id, fecha_pago, monto, tipo_pago, medio_pago, referencia, estado)
                     VALUES (?,?,?,?,?,?,?,?,?)`,
                    [pagoId, estId, cuotaId, fvStr, monto, 'PENSION', 'EFECTIVO', `REC-${String(pagoId).padStart(4, '0')}`, 'COMPLETADO']
                );
                pagoId++;
            }
            cuotaId++;
        }
        pensionId++;
    }

    // ---------- FICHAS MÉDICAS ----------
    const fichas = [
        [1, 'O+', 'Penicilina', null, null, null, 'Rosa Gomez', '987654321', 'Madre', 'Rímac Salud', 'POL001', 'Dr. Perez', '987111000', 'Sin observaciones'],
        [2, 'A+', null, 'Asma', 'Inhalador', null, 'Luis Lopez', '987654322', 'Padre', 'Pacífico', 'POL002', 'Dr. Ruiz', '987111001', 'Llevar inhalador'],
        [3, 'B+', null, null, null, null, 'Carmen Torres', '987654323', 'Madre', 'Rímac Salud', 'POL003', 'Dr. Perez', '987111002', null],
        [5, 'O-', 'Mariscos', null, null, null, 'Ana Castillo', '987654324', 'Madre', 'Mapfre', 'POL004', 'Dr. Vargas', '987111003', 'Alergia severa a mariscos'],
    ];
    let fichaId = 1;
    for (const f of fichas) {
        await connection.query(
            `INSERT INTO fichas_medicas (id, estudiante_id, tipo_sangre, alergias, condiciones_medicas, medicamentos_actuales, discapacidades, contacto_emergencia_nombre, contacto_emergencia_telefono, contacto_emergencia_relacion, seguro_medico, numero_poliza, medico_tratante, telefono_medico, observaciones)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            [fichaId++, ...f]
        );
    }
}

/* ------------------------------------------------------------------ */
/* INITIALIZATION                                                      */
/* ------------------------------------------------------------------ */

let initialized = false;

async function execMulti(connection, sqlText) {
    // Dividimos el schema en statements individuales por ";\n"
    const statements = sqlText
        .split(/;\s*\n/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    for (const stmt of statements) {
        await connection.query(stmt + ';');
    }
}

export async function initDatabase() {
    if (initialized) return true;

    const connection = await pool.getConnection();
    try {
        console.log('📋 [DB] Creando schema MySQL...');
        await execMulti(connection, SCHEMA);

        // Verificar si ya hay datos (para no duplicar el seed)
        const [rows] = await connection.query('SELECT COUNT(*) AS c FROM usuarios');
        const count = rows[0].c;
        if (count === 0) {
            console.log('🌱 [DB] Base vacía — poblando datos demo...');
            await seedDatabase(connection);
            console.log('✅ [DB] Datos demo cargados correctamente');
        } else {
            console.log(`ℹ️ [DB] La base ya contiene ${count} usuarios — seed omitido`);
        }

        initialized = true;
        return true;
    } catch (err) {
        console.error('❌ [DB] Error inicializando MySQL:', err.message);
        throw err;
    } finally {
        connection.release();
    }
}

export async function testConnection() {
    try {
        const conn = await pool.getConnection();
        await conn.query('SELECT 1');
        conn.release();
        console.log('✅ [DB] Conexión a MySQL establecida correctamente');
        return true;
    } catch (err) {
        console.error('❌ [DB] Error conectando a MySQL:', err.message);
        return false;
    }
}

export { pool, promisePool };
export default { pool, promisePool, testConnection, initDatabase };
