# TODO — Mejoras ACADEMIX 2.0 (Sesión Actual)

## 1. Base de Datos (browserDb.js)
- [x] Agregar columnas familiares/encargado a tabla estudiantes
- [x] Crear tabla horarios
- [x] Actualizar seed data con info familiar/encargado
- [x] Crear seed data de horarios

## 2. API Backend (browserApi.js)
- [x] Agregar campos familiares a EstudianteModel.create
- [x] Agregar campos familiares a EstudianteModel.update allowedFields
- [x] Crear HorarioModel con CRUD
- [x] Agregar horarios a getExpediente
- [x] Agregar routing de horarios en handleRequest
- [x] Crear horariosApi en api/horarios.js

## 3. Mergear Asistencias + PlanillaAsistencias
- [x] Crear Asistencias.jsx unificado con tabs (Planilla / Historial)
- [x] Eliminar ruta PlanillaAsistencias de App.jsx
- [x] Eliminar item Planilla Asistencia del Sidebar
- [x] Eliminar entrada getPageInfo de PlanillaAsistencias

## 4. Mergear Docentes + AsignacionDocentes
- [x] Crear Docentes.jsx unificado con tabs (Lista / Asignación)
- [x] Eliminar ruta AsignacionDocentes de App.jsx
- [x] Eliminar item Asignación Docentes del Sidebar
- [x] Eliminar entrada getPageInfo de AsignacionDocentes

## 5. Expediente - Info Personal y Familiar
- [x] Actualizar EstudianteForm con sección Información Familiar
- [x] Actualizar ExpedienteEstudiante con card de Info Personal ampliada
- [x] Actualizar ExpedienteEstudiante con card de Información Familiar/Encargado

## 6. Expediente - Horarios
- [x] Actualizar ExpedienteEstudiante con sección Horarios (crear/ver)

## 7. Build, Deploy y Test
- [x] Build del frontend
- [x] Deploy del sitio
- [x] Probar en navegador
- [x] Regenerar zip
- [x] Actualizar DEMO_README.md
