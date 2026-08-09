-- database/migration_ficha_medica.sql
-- ============================================================
-- MIGRACIÓN: agrega la tabla fichas_medicas a una base de datos
-- erp_colegio_demo ya existente (sin necesidad de re-ejecutar
-- init.sql completo, que borra la base de datos).
-- ============================================================
USE erp_colegio_demo;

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

CREATE INDEX idx_fichas_medicas_estudiante ON fichas_medicas(estudiante_id);
