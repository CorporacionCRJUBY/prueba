-- database/seed.sql
-- ============================================================
-- ERP COLEGIO - DATOS DE PRUEBA (SEED)
-- ============================================================

USE erp_colegio_demo;

-- ============================================================
-- 1. USUARIOS
-- ============================================================
-- Contraseña: Admin123! (hashed con bcrypt)
INSERT IGNORE INTO usuarios (username, email, password, nombres, apellidos, rol) 
VALUES 
('admin', 'admin@colegio.edu', '$2a$10$Wk16s6cL8siK51jsmlHaBuUMngj3kh7C4Ag4CTQO1ewrpbmCy0FS2', 'Administrador', 'Sistema', 'SUPER_ADMIN'),
('demo', 'demo@colegio.edu', '$2a$10$Wk16s6cL8siK51jsmlHaBuUMngj3kh7C4Ag4CTQO1ewrpbmCy0FS2', 'Usuario', 'Demo', 'ADMIN'),
('jperez', 'jperez@colegio.edu', '$2a$10$Wk16s6cL8siK51jsmlHaBuUMngj3kh7C4Ag4CTQO1ewrpbmCy0FS2', 'Juan', 'Pérez', 'DOCENTE'),
('mgarcia', 'mgarcia@colegio.edu', '$2a$10$Wk16s6cL8siK51jsmlHaBuUMngj3kh7C4Ag4CTQO1ewrpbmCy0FS2', 'María', 'García', 'DOCENTE'),
('secretaria', 'secretaria@colegio.edu', '$2a$10$Wk16s6cL8siK51jsmlHaBuUMngj3kh7C4Ag4CTQO1ewrpbmCy0FS2', 'Ana', 'Secretaria', 'SECRETARIA');

-- ============================================================
-- 2. GRADOS
-- ============================================================
INSERT IGNORE INTO grados (codigo, nombre, nivel, orden) VALUES
('1P', '1° Primaria', 'Primaria', 1),
('2P', '2° Primaria', 'Primaria', 2),
('3P', '3° Primaria', 'Primaria', 3),
('4P', '4° Primaria', 'Primaria', 4),
('5P', '5° Primaria', 'Primaria', 5),
('6P', '6° Primaria', 'Primaria', 6),
('1S', '1° Secundaria', 'Secundaria', 7),
('2S', '2° Secundaria', 'Secundaria', 8),
('3S', '3° Secundaria', 'Secundaria', 9),
('4S', '4° Secundaria', 'Secundaria', 10),
('5S', '5° Secundaria', 'Secundaria', 11);

-- ============================================================
-- 3. SECCIONES
-- ============================================================
INSERT IGNORE INTO secciones (codigo, nombre, letra, grado_id, capacidad_maxima) VALUES
('1P-A', '1° Primaria A', 'A', 1, 30),
('1P-B', '1° Primaria B', 'B', 1, 30),
('2P-A', '2° Primaria A', 'A', 2, 30),
('2P-B', '2° Primaria B', 'B', 2, 30),
('3P-A', '3° Primaria A', 'A', 3, 30),
('3P-B', '3° Primaria B', 'B', 3, 30),
('4P-A', '4° Primaria A', 'A', 4, 30),
('5P-A', '5° Primaria A', 'A', 5, 30),
('6P-A', '6° Primaria A', 'A', 6, 30),
('1S-A', '1° Secundaria A', 'A', 7, 35),
('1S-B', '1° Secundaria B', 'B', 7, 35),
('2S-A', '2° Secundaria A', 'A', 8, 35),
('3S-A', '3° Secundaria A', 'A', 9, 35),
('4S-A', '4° Secundaria A', 'A', 10, 35),
('5S-A', '5° Secundaria A', 'A', 11, 35);

-- ============================================================
-- 4. DOCENTES
-- ============================================================
INSERT IGNORE INTO docentes (codigo, nombres, apellidos, numero_documento, especialidad, email, fecha_ingreso) VALUES
('DOC-001', 'María Elena', 'García Sánchez', '40100001', 'Matemáticas', 'mgarcia@colegio.edu', '2020-03-01'),
('DOC-002', 'Juan Carlos', 'Rodríguez Pérez', '40100002', 'Comunicación', 'jrodriguez@colegio.edu', '2020-03-01'),
('DOC-003', 'Ana María', 'Torres Flores', '40100003', 'Ciencia', 'atorres@colegio.edu', '2021-03-01'),
('DOC-004', 'Luis Alberto', 'Ramírez López', '40100004', 'Historia', 'lramirez@colegio.edu', '2021-03-01'),
('DOC-005', 'Carmen Rosa', 'Martínez Gómez', '40100005', 'Inglés', 'cmartinez@colegio.edu', '2020-03-01'),
('DOC-006', 'Roberto Carlos', 'Fernández Díaz', '40100006', 'Arte', 'rfernandez@colegio.edu', '2022-03-01'),
('DOC-007', 'Patricia Isabel', 'López Torres', '40100007', 'Educación Física', 'plopez@colegio.edu', '2020-03-01');

-- ============================================================
-- 5. ESTUDIANTES (20 estudiantes con variedad de grados)
-- ============================================================
INSERT IGNORE INTO estudiantes (codigo, nombres, apellidos, fecha_nacimiento, genero, numero_documento, email, grado_id, seccion_id, fecha_ingreso) VALUES
-- 1° Primaria
('EST-001', 'Juan Carlos', 'Pérez Gómez', '2016-05-15', 'M', '12345678', 'jperez@estudiante.com', 1, 1, '2024-03-01'),
('EST-002', 'María Fernanda', 'González Torres', '2016-08-20', 'F', '87654321', 'mgonzalez@estudiante.com', 1, 2, '2024-03-01'),
('EST-003', 'José Luis', 'Martínez Sánchez', '2016-11-10', 'M', '23456789', 'jmartinez@estudiante.com', 1, 1, '2024-03-01'),
-- 2° Primaria
('EST-004', 'Ana Lucía', 'Rodríguez Flores', '2015-03-25', 'F', '98765432', 'arodriguez@estudiante.com', 2, 3, '2023-03-01'),
('EST-005', 'Carlos Alberto', 'Sánchez Ruiz', '2015-07-12', 'M', '34567890', 'csanchez@estudiante.com', 2, 4, '2023-03-01'),
('EST-006', 'Laura Valentina', 'Díaz Pérez', '2015-09-30', 'F', '45678901', 'ldiaz@estudiante.com', 2, 3, '2023-03-01'),
('EST-007', 'Diego Alejandro', 'Torres Gómez', '2015-12-18', 'M', '56789012', 'dtorres@estudiante.com', 2, 4, '2023-03-01'),
-- 3° Primaria
('EST-008', 'Sofía Isabel', 'Ramírez López', '2014-01-08', 'F', '67890123', 'sramirez@estudiante.com', 3, 5, '2022-03-01'),
('EST-009', 'Mateo Andrés', 'Fernández Cruz', '2014-04-22', 'M', '78901234', 'mfernandez@estudiante.com', 3, 6, '2022-03-01'),
('EST-010', 'Valentina María', 'Gutiérrez Mora', '2014-07-15', 'F', '89012345', 'vgutierrez@estudiante.com', 3, 5, '2022-03-01'),
('EST-011', 'Santiago José', 'Ortiz Reyes', '2014-10-05', 'M', '90123456', 'sortiz@estudiante.com', 3, 6, '2022-03-01'),
-- 4° Primaria
('EST-012', 'Isabella Cristina', 'Morales Castro', '2013-02-14', 'F', '01234567', 'imorales@estudiante.com', 4, 7, '2021-03-01'),
('EST-013', 'Emilio Javier', 'Vargas Romero', '2013-05-28', 'M', '12345670', 'evargas@estudiante.com', 4, 7, '2021-03-01'),
-- 5° Primaria
('EST-014', 'Valeria Nicole', 'Mendoza Salazar', '2012-08-10', 'F', '23456780', 'vmendoza@estudiante.com', 5, 8, '2020-03-01'),
('EST-015', 'Joaquín Andrés', 'Castro Molina', '2012-11-22', 'M', '34567891', 'jcastro@estudiante.com', 5, 8, '2020-03-01'),
-- 6° Primaria
('EST-016', 'Camila Sofia', 'Reyes Paredes', '2011-03-07', 'F', '45678902', 'creyes@estudiante.com', 6, 9, '2019-03-01'),
('EST-017', 'Luciano Mateo', 'Paredes Vega', '2011-06-19', 'M', '56789013', 'lparedes@estudiante.com', 6, 9, '2019-03-01'),
-- 1° Secundaria
('EST-018', 'Alejandra Gabriela', 'Cordero Silva', '2010-09-02', 'F', '67890124', 'acordero@estudiante.com', 7, 10, '2018-03-01'),
('EST-019', 'Felipe Ignacio', 'Salas Bravo', '2010-12-25', 'M', '78901235', 'fsalas@estudiante.com', 7, 11, '2018-03-01'),
-- 2° Secundaria
('EST-020', 'Regina Isabel', 'Navarro Peña', '2009-04-16', 'F', '89012346', 'rnavarro@estudiante.com', 8, 12, '2017-03-01');

-- ============================================================
-- 6. CURSOS
-- ============================================================
INSERT IGNORE INTO cursos (codigo, nombre, descripcion, horas_semanales, grado_id, docente_id) VALUES
-- 1° Primaria
('MAT-1P', 'Matemática', 'Matemáticas básicas para 1° de primaria', 5, 1, 1),
('COM-1P', 'Comunicación', 'Lenguaje y comunicación para 1° de primaria', 5, 1, 2),
('CIE-1P', 'Ciencia', 'Ciencias naturales para 1° de primaria', 4, 1, 3),
-- 2° Primaria
('MAT-2P', 'Matemática', 'Matemáticas para 2° de primaria', 5, 2, 1),
('COM-2P', 'Comunicación', 'Lenguaje para 2° de primaria', 5, 2, 2),
('CIE-2P', 'Ciencia', 'Ciencias para 2° de primaria', 4, 2, 3),
-- 3° Primaria
('MAT-3P', 'Matemática', 'Matemáticas para 3° de primaria', 5, 3, 1),
('COM-3P', 'Comunicación', 'Lenguaje para 3° de primaria', 5, 3, 2),
('HIS-3P', 'Historia', 'Historia para 3° de primaria', 3, 3, 4),
-- 4° Primaria
('MAT-4P', 'Matemática', 'Matemáticas para 4° de primaria', 5, 4, 1),
('COM-4P', 'Comunicación', 'Lenguaje para 4° de primaria', 5, 4, 2),
('ING-4P', 'Inglés', 'Inglés básico para 4° de primaria', 3, 4, 5),
-- 5° Primaria
('MAT-5P', 'Matemática', 'Matemáticas para 5° de primaria', 5, 5, 1),
('COM-5P', 'Comunicación', 'Lenguaje para 5° de primaria', 5, 5, 2),
('CIE-5P', 'Ciencia', 'Ciencias para 5° de primaria', 4, 5, 3),
-- 6° Primaria
('MAT-6P', 'Matemática', 'Matemáticas para 6° de primaria', 5, 6, 1),
('COM-6P', 'Comunicación', 'Lenguaje para 6° de primaria', 5, 6, 2),
('ING-6P', 'Inglés', 'Inglés para 6° de primaria', 3, 6, 5),
-- 1° Secundaria
('MAT-1S', 'Álgebra', 'Álgebra para 1° de secundaria', 6, 7, 1),
('COM-1S', 'Literatura', 'Literatura para 1° de secundaria', 5, 7, 2),
('BIO-1S', 'Biología', 'Biología para 1° de secundaria', 4, 7, 3),
('HIS-1S', 'Historia Universal', 'Historia para 1° de secundaria', 4, 7, 4),
('ING-1S', 'Inglés', 'Inglés para 1° de secundaria', 3, 7, 5);

-- ============================================================
-- 7. EVALUACIONES
-- ============================================================
INSERT IGNORE INTO evaluaciones (codigo, nombre, descripcion, curso_id, tipo, ponderacion, estado) VALUES
-- Evaluaciones para Matemáticas 2° Primaria
('EV-001', 'Evaluación Diagnóstica', 'Diagnóstico inicial de matemáticas', 1, 'DIAGNOSTICA', 1.0, 'PUBLICADA'),
('EV-002', 'Examen Parcial - Unidad 1', 'Examen de la unidad 1: Números del 0 al 99', 1, 'PRACTICA', 2.0, 'PUBLICADA'),
('EV-003', 'Examen Parcial - Unidad 2', 'Examen de la unidad 2: Sumas y restas', 1, 'PRACTICA', 2.0, 'PUBLICADA'),
('EV-004', 'Examen Final', 'Examen final de matemáticas', 1, 'PRACTICA', 3.0, 'PENDIENTE'),
-- Evaluaciones para Comunicación 2° Primaria
('EV-005', 'Evaluación Diagnóstica', 'Diagnóstico inicial de comunicación', 2, 'DIAGNOSTICA', 1.0, 'PUBLICADA'),
('EV-006', 'Examen Parcial', 'Examen de comunicación', 2, 'PRACTICA', 2.0, 'PUBLICADA'),
-- Evaluaciones para Matemáticas 3° Primaria
('EV-007', 'Evaluación Diagnóstica', 'Diagnóstico inicial', 4, 'DIAGNOSTICA', 1.0, 'PUBLICADA'),
('EV-008', 'Examen Parcial', 'Examen de la unidad 1', 4, 'PRACTICA', 2.0, 'PUBLICADA'),
-- Evaluaciones para Ciencia 2° Primaria
('EV-009', 'Evaluación Formativa', 'Evaluación formativa de ciencias', 3, 'FORMATIVA', 1.0, 'PUBLICADA');

-- ============================================================
-- 8. NOTAS
-- ============================================================
INSERT IGNORE INTO notas (estudiante_id, evaluacion_id, nota, publicado) VALUES
-- Notas de estudiantes de 2° Primaria
(1, 1, 16.5, TRUE),
(1, 2, 15.0, TRUE),
(1, 3, 17.0, TRUE),
(1, 4, 14.5, FALSE),
(2, 1, 17.0, TRUE),
(2, 2, 18.5, TRUE),
(2, 3, 16.0, TRUE),
(3, 1, 14.0, TRUE),
(3, 2, 13.5, TRUE),
(3, 3, 15.0, TRUE),
-- Notas de estudiantes de 3° Primaria
(5, 7, 16.0, TRUE),
(5, 8, 15.5, TRUE),
(6, 7, 18.0, TRUE),
(6, 8, 17.5, TRUE),
(7, 7, 14.0, TRUE),
(7, 8, 13.0, TRUE),
-- Más notas
(4, 1, 19.0, TRUE),
(5, 1, 13.5, TRUE),
(8, 7, 15.0, TRUE),
(9, 7, 17.0, TRUE);

-- ============================================================
-- 9. ASISTENCIAS (Últimos 10 días)
-- ============================================================
INSERT IGNORE INTO asistencias (estudiante_id, curso_id, fecha, tipo) VALUES
-- Asistencias de estudiantes de 2° Primaria
(1, 1, CURDATE(), 'P'),
(1, 2, CURDATE(), 'P'),
(1, 1, CURDATE() - INTERVAL 1 DAY, 'P'),
(1, 2, CURDATE() - INTERVAL 1 DAY, 'P'),
(1, 1, CURDATE() - INTERVAL 2 DAY, 'T'),
(1, 2, CURDATE() - INTERVAL 2 DAY, 'P'),
(2, 1, CURDATE(), 'P'),
(2, 2, CURDATE(), 'P'),
(2, 1, CURDATE() - INTERVAL 1 DAY, 'P'),
(2, 2, CURDATE() - INTERVAL 1 DAY, 'P'),
(2, 1, CURDATE() - INTERVAL 2 DAY, 'P'),
(2, 2, CURDATE() - INTERVAL 2 DAY, 'P'),
(3, 1, CURDATE(), 'P'),
(3, 2, CURDATE(), 'T'),
(3, 1, CURDATE() - INTERVAL 1 DAY, 'J'),
(3, 2, CURDATE() - INTERVAL 1 DAY, 'P'),
(3, 1, CURDATE() - INTERVAL 2 DAY, 'P'),
(3, 2, CURDATE() - INTERVAL 2 DAY, 'P'),
-- asistencias de estudiantes de 3° Primaria
(5, 4, CURDATE(), 'P'),
(5, 5, CURDATE(), 'P'),
(5, 4, CURDATE() - INTERVAL 1 DAY, 'P'),
(5, 5, CURDATE() - INTERVAL 1 DAY, 'P'),
(5, 4, CURDATE() - INTERVAL 2 DAY, 'P'),
(5, 5, CURDATE() - INTERVAL 2 DAY, 'T'),
(6, 4, CURDATE(), 'P'),
(6, 5, CURDATE(), 'P'),
(6, 4, CURDATE() - INTERVAL 1 DAY, 'P'),
(6, 5, CURDATE() - INTERVAL 1 DAY, 'T'),
(6, 4, CURDATE() - INTERVAL 2 DAY, 'P'),
(6, 5, CURDATE() - INTERVAL 2 DAY, 'P'),
(7, 4, CURDATE(), 'J'),
(7, 5, CURDATE(), 'J'),
(7, 4, CURDATE() - INTERVAL 1 DAY, 'P'),
(7, 5, CURDATE() - INTERVAL 1 DAY, 'P'),
(7, 4, CURDATE() - INTERVAL 2 DAY, 'P'),
(7, 5, CURDATE() - INTERVAL 2 DAY, 'P'),
(8, 7, CURDATE(), 'P'),
(8, 8, CURDATE(), 'P'),
(9, 7, CURDATE(), 'P'),
(9, 8, CURDATE(), 'P'),
(10, 7, CURDATE(), 'T'),
(10, 8, CURDATE(), 'P'),
(11, 7, CURDATE(), 'P'),
(11, 8, CURDATE(), 'P'),
-- Estudiantes de otros grados
(12, 10, CURDATE(), 'P'),
(13, 10, CURDATE(), 'P'),
(14, 13, CURDATE(), 'P'),
(15, 13, CURDATE(), 'P'),
(16, 16, CURDATE(), 'P'),
(17, 16, CURDATE(), 'P'),
(18, 19, CURDATE(), 'P'),
(19, 19, CURDATE(), 'P'),
(20, 23, CURDATE(), 'P');

-- ============================================================
-- 10. PENSIONES
-- ============================================================
INSERT IGNORE INTO pensiones (estudiante_id, mes, monto, fecha_vencimiento, estado) VALUES
(1, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE'),
(2, '2025-03-01', 475.00, '2025-03-10', 'PENDIENTE'),
(3, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE'),
(4, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE'),
(5, '2025-03-01', 450.00, '2025-03-10', 'PENDIENTE'),
(6, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE'),
(7, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE'),
(8, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE'),
(9, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE'),
(10, '2025-03-01', 500.00, '2025-03-10', 'PENDIENTE');

-- ============================================================
-- 11. CUOTAS (3 primeras cuotas de cada pensión)
-- ============================================================
INSERT IGNORE INTO cuotas (pension_id, numero_cuota, fecha_vencimiento, monto, saldo_pendiente, estado) VALUES
-- Pensión 1 (Juan)
(1, 1, '2025-03-05', 50.00, 0.00, 'PAGADA'),
(1, 2, '2025-04-05', 50.00, 0.00, 'PAGADA'),
(1, 3, '2025-05-05', 50.00, 50.00, 'PENDIENTE'),
(1, 4, '2025-06-05', 50.00, 50.00, 'PENDIENTE'),
(1, 5, '2025-07-05', 50.00, 50.00, 'PENDIENTE'),
-- Pensión 2 (María)
(2, 1, '2025-03-05', 47.50, 0.00, 'PAGADA'),
(2, 2, '2025-04-05', 47.50, 0.00, 'PAGADA'),
(2, 3, '2025-05-05', 47.50, 47.50, 'PENDIENTE'),
-- Pensión 3 (José)
(3, 1, '2025-03-05', 50.00, 0.00, 'PAGADA'),
(3, 2, '2025-04-05', 50.00, 50.00, 'VENCIDA'),
(3, 3, '2025-05-05', 50.00, 50.00, 'PENDIENTE'),
-- Pensión 4 (Ana)
(4, 1, '2025-03-05', 50.00, 0.00, 'PAGADA'),
(4, 2, '2025-04-05', 50.00, 0.00, 'PAGADA'),
(4, 3, '2025-05-05', 50.00, 50.00, 'PENDIENTE'),
-- Pensión 5 (Carlos)
(5, 1, '2025-03-05', 45.00, 0.00, 'PAGADA'),
(5, 2, '2025-04-05', 45.00, 45.00, 'PENDIENTE'),
(5, 3, '2025-05-05', 45.00, 45.00, 'PENDIENTE'),
-- Pensión 6 (Laura)
(6, 1, '2025-03-05', 50.00, 50.00, 'PENDIENTE'),
(6, 2, '2025-04-05', 50.00, 50.00, 'PENDIENTE'),
-- Pensión 7 (Diego)
(7, 1, '2025-03-05', 50.00, 50.00, 'VENCIDA'),
(7, 2, '2025-04-05', 50.00, 50.00, 'VENCIDA'),
-- Pensión 8 (Sofía)
(8, 1, '2025-03-05', 50.00, 0.00, 'PAGADA'),
-- Pensión 9 (Mateo)
(9, 1, '2025-03-05', 50.00, 50.00, 'PENDIENTE'),
-- Pensión 10 (Valentina)
(10, 1, '2025-03-05', 50.00, 50.00, 'PENDIENTE');

-- ============================================================
-- 12. PAGOS
-- ============================================================
INSERT IGNORE INTO pagos (estudiante_id, cuota_id, fecha_pago, monto, tipo_pago, medio_pago) VALUES
(1, 1, '2025-03-01', 50.00, 'PENSION', 'EFECTIVO'),
(1, 2, '2025-04-01', 50.00, 'PENSION', 'TRANSFERENCIA'),
(2, 4, '2025-03-02', 47.50, 'PENSION', 'EFECTIVO'),
(2, 5, '2025-04-02', 47.50, 'PENSION', 'EFECTIVO'),
(3, 9, '2025-03-03', 50.00, 'PENSION', 'TARJETA'),
(4, 13, '2025-03-04', 50.00, 'PENSION', 'EFECTIVO'),
(4, 14, '2025-04-04', 50.00, 'PENSION', 'EFECTIVO'),
(5, 17, '2025-03-05', 45.00, 'PENSION', 'TRANSFERENCIA'),
(8, 28, '2025-03-06', 50.00, 'PENSION', 'EFECTIVO');

-- ============================================================
-- 13. MOSTRAR RESUMEN
-- ============================================================
SELECT '✅ Base de datos completada exitosamente!' AS Mensaje;

SELECT '📊 Resumen de datos:' AS '';
SELECT CONCAT('👥 Usuarios: ', COUNT(*)) FROM usuarios;
SELECT CONCAT('👨‍🎓 Estudiantes: ', COUNT(*)) FROM estudiantes;
SELECT CONCAT('👨‍🏫 Docentes: ', COUNT(*)) FROM docentes;
SELECT CONCAT('📚 Cursos: ', COUNT(*)) FROM cursos;
SELECT CONCAT('📝 Evaluaciones: ', COUNT(*)) FROM evaluaciones;
SELECT CONCAT('📊 Notas: ', COUNT(*)) FROM notas;
SELECT CONCAT('✅ Asistencias: ', COUNT(*)) FROM asistencias;
SELECT CONCAT('💰 Pensiones: ', COUNT(*)) FROM pensiones;
SELECT CONCAT('💳 Cuotas: ', COUNT(*)) FROM cuotas;
SELECT CONCAT('💵 Pagos: ', COUNT(*)) FROM pagos;