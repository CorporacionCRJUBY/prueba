-- ============================================================
-- ERP COLEGIO - BASE DE DATOS COMPLETA
-- ============================================================

DROP DATABASE IF EXISTS erp_colegio_demo;
CREATE DATABASE IF NOT EXISTS erp_colegio_demo
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE erp_colegio_demo;

-- ============================================================
-- TABLA: usuarios
-- ============================================================
CREATE TABLE IF NOT EXISTS usuarios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    nombres VARCHAR(100),
    apellidos VARCHAR(100),
    rol ENUM('SUPER_ADMIN', 'ADMIN', 'DIRECTOR', 'COORDINADOR', 'DOCENTE', 'SECRETARIA', 'ESTUDIANTE', 'PADRE') DEFAULT 'ADMIN',
    foto_url VARCHAR(255),
    ultimo_login DATETIME,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLA: grados
-- ============================================================
CREATE TABLE IF NOT EXISTS grados (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    nivel VARCHAR(50),
    orden INT DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLA: secciones
-- ============================================================
CREATE TABLE IF NOT EXISTS secciones (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    letra VARCHAR(1) NOT NULL,
    grado_id INT,
    capacidad_maxima INT DEFAULT 30,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (grado_id) REFERENCES grados(id) ON DELETE CASCADE
);

-- ============================================================
-- TABLA: estudiantes
-- ============================================================
CREATE TABLE IF NOT EXISTS estudiantes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    fecha_nacimiento DATE NOT NULL,
    genero VARCHAR(1),
    tipo_documento VARCHAR(20) DEFAULT 'DNI',
    numero_documento VARCHAR(20) UNIQUE NOT NULL,
    direccion VARCHAR(255),
    telefono VARCHAR(20),
    email VARCHAR(100),
    foto_url VARCHAR(255),
    fecha_ingreso DATE,
    estado VARCHAR(20) DEFAULT 'ACTIVO',
    grado_id INT,
    seccion_id INT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (grado_id) REFERENCES grados(id) ON DELETE SET NULL,
    FOREIGN KEY (seccion_id) REFERENCES secciones(id) ON DELETE SET NULL
);

-- ============================================================
-- TABLA: docentes
-- ============================================================
CREATE TABLE IF NOT EXISTS docentes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    fecha_nacimiento DATE,
    tipo_documento VARCHAR(20) DEFAULT 'DNI',
    numero_documento VARCHAR(20) UNIQUE NOT NULL,
    direccion VARCHAR(255),
    telefono VARCHAR(20),
    email VARCHAR(100),
    foto_url VARCHAR(255),
    especialidad VARCHAR(100),
    fecha_ingreso DATE,
    estado VARCHAR(20) DEFAULT 'ACTIVO',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLA: cursos
-- ============================================================
CREATE TABLE IF NOT EXISTS cursos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    horas_semanales INT DEFAULT 4,
    grado_id INT,
    docente_id INT,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (grado_id) REFERENCES grados(id) ON DELETE SET NULL,
    FOREIGN KEY (docente_id) REFERENCES docentes(id) ON DELETE SET NULL
);

-- ============================================================
-- TABLA: evaluaciones
-- ============================================================
CREATE TABLE IF NOT EXISTS evaluaciones (
    id INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(20) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    curso_id INT,
    tipo VARCHAR(50) DEFAULT 'PRACTICA',
    ponderacion DECIMAL(5,2) DEFAULT 1.0,
    puntaje_maximo DECIMAL(5,2) DEFAULT 20.00,
    fecha_publicacion DATE,
    fecha_cierre DATE,
    estado VARCHAR(20) DEFAULT 'PENDIENTE',
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (curso_id) REFERENCES cursos(id) ON DELETE CASCADE
);

-- ============================================================
-- TABLA: notas
-- ============================================================
CREATE TABLE IF NOT EXISTS notas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    estudiante_id INT,
    evaluacion_id INT,
    nota DECIMAL(5,2),
    nota_letra VARCHAR(2),
    comentario TEXT,
    estado VARCHAR(20) DEFAULT 'REGISTRADA',
    publicado BOOLEAN DEFAULT FALSE,
    fecha_publicacion DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE,
    FOREIGN KEY (evaluacion_id) REFERENCES evaluaciones(id) ON DELETE CASCADE
);

-- ============================================================
-- TABLA: asistencias
-- ============================================================
CREATE TABLE IF NOT EXISTS asistencias (
    id INT PRIMARY KEY AUTO_INCREMENT,
    estudiante_id INT,
    curso_id INT,
    fecha DATE NOT NULL,
    tipo VARCHAR(2) DEFAULT 'P',
    justificacion TEXT,
    observaciones TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE,
    FOREIGN KEY (curso_id) REFERENCES cursos(id) ON DELETE CASCADE,
    UNIQUE KEY unique_asistencia (estudiante_id, curso_id, fecha)
);

-- ============================================================
-- TABLA: pensiones
-- ============================================================
CREATE TABLE IF NOT EXISTS pensiones (
    id INT PRIMARY KEY AUTO_INCREMENT,
    estudiante_id INT,
    mes DATE NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    fecha_vencimiento DATE,
    estado VARCHAR(20) DEFAULT 'PENDIENTE',
    observaciones TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE
);

-- ============================================================
-- TABLA: cuotas
-- ============================================================
CREATE TABLE IF NOT EXISTS cuotas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    pension_id INT,
    numero_cuota INT NOT NULL,
    fecha_vencimiento DATE NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    mora DECIMAL(10,2) DEFAULT 0,
    monto_pagado DECIMAL(10,2) DEFAULT 0,
    saldo_pendiente DECIMAL(10,2) DEFAULT 0,
    estado VARCHAR(20) DEFAULT 'PENDIENTE',
    fecha_pago DATE,
    comprobante_pago VARCHAR(255),
    metodo_pago VARCHAR(50),
    observaciones TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (pension_id) REFERENCES pensiones(id) ON DELETE CASCADE
);

-- ============================================================
-- TABLA: pagos
-- ============================================================
CREATE TABLE IF NOT EXISTS pagos (
    id INT PRIMARY KEY AUTO_INCREMENT,
    estudiante_id INT,
    cuota_id INT,
    fecha_pago DATE NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    tipo_pago VARCHAR(50) DEFAULT 'PENSION',
    medio_pago VARCHAR(50) DEFAULT 'EFECTIVO',
    referencia VARCHAR(100),
    estado VARCHAR(20) DEFAULT 'COMPLETADO',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE,
    FOREIGN KEY (cuota_id) REFERENCES cuotas(id) ON DELETE SET NULL
);

-- ============================================================
-- TABLA: fichas_medicas
-- ============================================================
CREATE TABLE IF NOT EXISTS fichas_medicas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    estudiante_id INT NOT NULL UNIQUE,
    tipo_sangre VARCHAR(5),
    alergias TEXT,
    condiciones_medicas TEXT,
    medicamentos_actuales TEXT,
    discapacidades TEXT,
    contacto_emergencia_nombre VARCHAR(150),
    contacto_emergencia_telefono VARCHAR(20),
    contacto_emergencia_relacion VARCHAR(50),
    seguro_medico VARCHAR(100),
    numero_poliza VARCHAR(50),
    medico_tratante VARCHAR(150),
    telefono_medico VARCHAR(20),
    observaciones TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estudiante_id) REFERENCES estudiantes(id) ON DELETE CASCADE
);

-- ============================================================
-- TABLA: auditoria
-- ============================================================
CREATE TABLE IF NOT EXISTS auditoria (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    modulo VARCHAR(50) NOT NULL,
    accion VARCHAR(50) NOT NULL,
    tabla_afectada VARCHAR(100),
    id_registro INT,
    datos_anteriores JSON,
    datos_nuevos JSON,
    descripcion TEXT,
    fecha_evento TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- ============================================================
-- ÍNDICES PARA OPTIMIZACIÓN
-- ============================================================
CREATE INDEX idx_estudiantes_codigo ON estudiantes(codigo);
CREATE INDEX idx_estudiantes_documento ON estudiantes(numero_documento);
CREATE INDEX idx_estudiantes_nombres ON estudiantes(nombres, apellidos);
CREATE INDEX idx_estudiantes_grado ON estudiantes(grado_id);
CREATE INDEX idx_docentes_codigo ON docentes(codigo);
CREATE INDEX idx_cursos_grado ON cursos(grado_id);
CREATE INDEX idx_cursos_docente ON cursos(docente_id);
CREATE INDEX idx_evaluaciones_curso ON evaluaciones(curso_id);
CREATE INDEX idx_notas_estudiante ON notas(estudiante_id);
CREATE INDEX idx_notas_evaluacion ON notas(evaluacion_id);
CREATE INDEX idx_asistencias_estudiante ON asistencias(estudiante_id);
CREATE INDEX idx_asistencias_curso ON asistencias(curso_id);
CREATE INDEX idx_asistencias_fecha ON asistencias(fecha);
CREATE INDEX idx_pensiones_estudiante ON pensiones(estudiante_id);
CREATE INDEX idx_cuotas_pension ON cuotas(pension_id);
CREATE INDEX idx_cuotas_estado ON cuotas(estado);
CREATE INDEX idx_cuotas_vencimiento ON cuotas(fecha_vencimiento);
CREATE INDEX idx_pagos_estudiante ON pagos(estudiante_id);
CREATE INDEX idx_pagos_fecha ON pagos(fecha_pago);
CREATE INDEX idx_fichas_medicas_estudiante ON fichas_medicas(estudiante_id);
CREATE INDEX idx_auditoria_fecha ON auditoria(fecha_evento);
CREATE INDEX idx_auditoria_usuario ON auditoria(usuario_id);

-- ============================================================
-- DATOS INICIALES
-- ============================================================
INSERT IGNORE INTO grados (codigo, nombre, nivel, orden) VALUES
('1P', '1° Primaria', 'Primaria', 1),
('2P', '2° Primaria', 'Primaria', 2),
('3P', '3° Primaria', 'Primaria', 3),
('4P', '4° Primaria', 'Primaria', 4),
('5P', '5° Primaria', 'Primaria', 5),
('6P', '6° Primaria', 'Primaria', 6);

INSERT IGNORE INTO secciones (codigo, nombre, letra, grado_id) VALUES
('1P-A', '1° Primaria A', 'A', 1),
('1P-B', '1° Primaria B', 'B', 1),
('2P-A', '2° Primaria A', 'A', 2),
('3P-A', '3° Primaria A', 'A', 3);

INSERT IGNORE INTO usuarios (username, email, password, nombres, apellidos, rol) VALUES
('admin', 'admin@academix.edu', '$2a$10$YKPqZIzE9qQOdQKtKZQ8gO6uLClvDdYVF5F9YvB5QwVp3ePJvVlU6', 'Administrador', 'Sistema', 'SUPER_ADMIN'),
('director', 'director@academix.edu', '$2a$10$YKPqZIzE9qQOdQKtKZQ8gO6uLClvDdYVF5F9YvB5QwVp3ePJvVlU6', 'Carlos', 'Mendoza', 'DIRECTOR'),
('docente1', 'docente1@academix.edu', '$2a$10$YKPqZIzE9qQOdQKtKZQ8gO6uLClvDdYVF5F9YvB5QwVp3ePJvVlU6', 'María', 'García', 'DOCENTE'),
('docente2', 'docente2@academix.edu', '$2a$10$YKPqZIzE9qQOdQKtKZQ8gO6uLClvDdYVF5F9YvB5QwVp3ePJvVlU6', 'Juan', 'Pérez', 'DOCENTE');