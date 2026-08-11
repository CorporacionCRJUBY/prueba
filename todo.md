# ACADEMIX — Master Task List (New Direction Academy)

## Phase 1 — Foundation & Visual Identity
- [x] Analyze full codebase (backend + frontend + browserApi)
- [x] Review Excel attendance template (CL_JULIO.xlsx) format
- [x] Review new logo (New Direction Academy)
- [x] Change color scheme to purple/lilac (morado/lila) in tokens.css
- [x] Replace logo.png (frontend + backend) with New Direction Academy logo
- [x] Add i18n system (English USA + Spanish Latin American) with language toggle

## Phase 2 — Database & Schema (backend database.js + frontend browserDb.js)
- [x] Add `sucursales` table (2 campuses, same name, different zones)
- [x] Add `horarios_generales` table (general schedule Mon-Fri, modifiable)
- [x] Add `sucursal_id` to relevant tables (estudiantes, docentes, cursos, horarios_generales)
- [x] Add `fecha_hora` and `bloqueado` to asistencias (time-window locking)
- [x] Add `encargado_foto_frontal`, `encargado_foto_posterior` to estudiantes (ID scanning)
- [x] Seed demo data for sucursales + horarios_generales

## Phase 3 — Backend Controllers/Models/Routes (mirror in browserApi.js)
- [x] Sucursal controller/model/routes
- [x] HorarioGeneral controller/model/routes (full Mon-Fri schedule CRUD)
- [x] Update Asistencia controller: 24h time-window restriction for DOCENTE (ADMIN privileged, SUPER_ADMIN full)
- [x] Update Estudiante controller: add ID scan photo fields
- [x] Update Docente controller: fix user-profile linkage, add attendance section
- [x] Reportes controller: financial + attendance PDF reports (admin/superadmin)
- [x] Tutores/Buscador controller: QR code lookup by cédula
- [x] Mirror ALL new controllers in browserApi.js (sucursalCtrl, horarioGeneralCtrl, reporteCtrl, tutorCtrl + updated asistenciaCtrl)
- [x] Register new routes in backend/src/app.js and backend/src/routes/index.js

## Phase 4 — Frontend Pages & Components
- [x] Horario General page (Mon-Fri grid, modifiable times/subjects/lessons)
- [x] Fix Docente profile (DocenteDetail) — working attendance + all sections
- [x] Buscador de Tutores page (QR search without expediente)
- [x] QR virtual card component (student ID/cédula + info)
- [x] Reportes page (financial + attendance, preview before PDF download)
- [x] Attendance time-window logic in Docente Asistencias
- [x] Guardian ID scanning (front/back) in EstudianteForm/Expediente
- [x] Sucursales management page
- [x] Planilla de Asistencia matching Excel format (Monthly, O/U/E/P codes, day headers, totals)
- [x] Language toggle in Header
- [x] Update Sidebar with new menu items
- [x] Add API clients in frontend for new endpoints
- [x] Update App.jsx routing with new routes

## Phase 5 — Bug Fixes & Polish
- [x] Fix routing issues (duplicate /perfil route)
- [x] Fix any broken imports/components
- [x] Verify build compiles
- [x] Fix HorarioGeneralModel schema mismatch (dia vs dia_semana)
- [x] Fix Sucursales stats showing 0/0 (added sucursal_id to seed data)
- [x] Fix double-quoted string literals in SQL queries (translateSql)
- [x] Fix reporteCtrl.getFinanciero (safe() destructuring + subqueries)
- [x] Fix reporteCtrl.getAsistencia (safe() destructuring + correct attendance codes)
- [x] Fix reporteCtrl.getPlanilla (safe() destructuring + correct attendance codes + params)
- [x] Fix Reportes.jsx planilla display (FI/FJ instead of A/O)
- [x] Test Reporte Financiero — verified working
- [x] Test Reporte de Asistencia — verified working
- [x] Test Planilla de Asistencia — verified working
- [x] Test PDF export functionality — verified: generates 5320 char HTML with header, tables, financial data
- [x] Test Docente role (Horario, Asistencias with time-window) - verified in prior session
- [x] Test Estudiante role (Dashboard, Notas, Asistencias, Horario - all working)
- [x] Test Padre role (Dashboard, Seguimiento, Pagos - all working)
- [x] Test language toggle (EN/ES) - Padres pages fully translated, verified working
- [x] Test Usuarios page (SUPER_ADMIN) - 9 users shown with roles, status, edit/deactivate actions
- [x] Test Mi Perfil page - works for SUPER_ADMIN, fixed sidebar/header navigation to use role-based path
- [x] Final clean build + deploy — 162 modules, 0 errors, deployed to sites.super.myninja.ai
