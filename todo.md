# ACADEMIX 2.0 — Rediseño Backend + Frontend (Demo Perfecto)

## 1. Backend — Capa de datos real (MySQL)
- [x] Reescribir `backend/src/config/database.js` para usar MySQL real (mysql2) — versión SQLite previa lista como respaldo
- [x] Instalar MariaDB/MySQL en el sandbox
- [x] Crear archivo `backend/.env` con credenciales MySQL
- [x] Crear script de inicialización: crear BD, tablas (schema MySQL nativo) y seed con datos demo
- [x] Verificar conexión y que el backend levante con MySQL
- [x] Probar login (admin/Admin123!) y endpoints principales contra MySQL

## 2. Frontend — Usar API real del backend
- [x] config.js apunta a /api (relativo)
- [x] Dependencias frontend instaladas
- [x] Re-enable browserAdapter en axios.js (SQLite WASM en navegador para deploy estático)
- [x] Rebuild frontend (vite build) → dist/ (single-file, ~855KB)

## 3. Integración + Testing
- [x] Levantar backend (sirve API + frontend estático en mismo puerto)
- [x] Probar CRUD de estudiantes, dashboard, etc. contra MySQL (backend local)
- [x] Probar login + dashboard + todas las páginas en browser con browserAdapter (SQLite WASM)
- [x] Corregir field name mismatches (estudiante_nombre vs estudiante_nombres) en Pagos, Asistencias, Pensiones
- [x] Corregir Pensiones (monto_base/monto_final/numero_cuotas → monto/total_pagado/total_cuotas + estado_actual)
- [x] Deploy sitio público estático via deploy tool

## 4. Entrega
- [x] Confirmar todo funciona end-to-end (login, dashboard, CRUD en sitio desplegado)
- [x] Entregar URL pública + credenciales demo
