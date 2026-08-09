# TODO — Conexión MySQL Real (erp_colegio_demo)

## 1. Base de Datos MySQL
- [x] Crear database erp_colegio_demo y usuario ADMIN
- [x] Otorgar permisos al usuario ADMIN sobre la database

## 2. Configuración Backend (.env)
- [x] Actualizar .env con credenciales (ADMIN / J-Admin-Crfenix123 / erp_colegio_demo)

## 3. Schema Backend (database.js)
- [x] Agregar columnas familiares/encargado a tabla estudiantes en SCHEMA
- [x] Agregar tabla horarios al SCHEMA
- [x] Actualizar seed data con info familiar/encargado
- [x] Agregar seed data de horarios

## 4. Modelos y Controladores Backend
- [x] Actualizar EstudianteModel.create con campos familiares
- [x] Actualizar EstudianteModel.update allowedFields con campos familiares
- [x] Crear HorarioModel con CRUD
- [x] Registrar HorarioModel en models/index.js
- [x] Crear horarioController con CRUD
- [x] Agregar rutas de horarios en estudianteRoutes.js
- [x] Agregar horarios al getExpediente del estudianteController

## 5. Probar Conexión
- [x] Instalar dependencias del backend
- [x] Ejecutar initDatabase y verificar conexión
- [x] Verificar tablas y datos creados (15 tablas, 8 usuarios, 12 estudiantes, 15 horarios)
- [x] Iniciar servidor y probar API (login, estudiantes, horarios, expediente)
- [x] Probar CRUD de horarios (crear, actualizar, eliminar)
- [x] Probar crear estudiante con info familiar
- [x] Exponer puerto 3000 para acceso público
