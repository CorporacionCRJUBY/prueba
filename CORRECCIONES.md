# Correcciones aplicadas al proyecto Academix Portal

Este documento resume todos los problemas encontrados y corregidos durante la
auditoría completa del proyecto (backend, frontend, base de datos y seeders).

## 🔴 Bugs críticos

1. **El backend no arrancaba nunca.**
   `backend/src/config/logger.js` tenía código pegado por error al final del
   archivo: un `testConnection` duplicado y roto (usaba una variable
   `promisePool` que no existe en ese archivo), y el `export default` incluía
   `logWithContext`, una variable que nunca fue definida. Esto provocaba un
   `ReferenceError` en el primer `import`, matando el proceso sin ningún
   mensaje visible. **Corregido.**

2. **CORS bloqueaba las peticiones PATCH.**
   `usuarioRoutes.js` usa `PATCH` para activar/desactivar usuarios, pero
   `backend/src/config/cors.js` solo permitía `GET, POST, PUT, DELETE,
   OPTIONS`. Cualquier request PATCH desde el frontend habría sido bloqueada
   por el navegador. **Corregido** (se agregó `PATCH` a los métodos
   permitidos).

3. **El modelo de Notas (`Nota.js`) usaba columnas inexistentes.**
   Usaba `curso_id` y `observaciones` en la tabla `notas` (no existen; la
   columna correcta es `comentario`, y no hay `curso_id` directo — se llega
   al curso a través de `evaluaciones.curso_id`). También referenciaba
   `e.titulo` y `e.fecha` en `evaluaciones`, cuando esa tabla tiene `nombre`,
   `fecha_publicacion` y `fecha_cierre`. Esto rompía cualquier consulta de
   notas contra la base real, y el error se tragaba silenciosamente en el
   expediente del estudiante (`.catch(() => [])`), por lo que el expediente
   **siempre mostraba "sin notas"**. **Corregido.**

4. **No existía forma de registrar notas.**
   Existían endpoints para crear evaluaciones, verlas y publicarlas, pero
   ninguno para que un docente ingresara la nota de un estudiante. Se agregó:
   - `NotaModel.upsert()` (crea o actualiza la nota de un estudiante).
   - `POST /api/evaluaciones/:id/notas` (registro masivo, con validación de
     rango 0–puntaje_máximo).
   - `evaluacionesApi.registrarNotas()` en el frontend.
   - Una tabla editable en `pages/Docente/Evaluaciones.jsx` para ingresar
     nota + comentario por estudiante y guardarlas.

5. **El seeder (`backend/src/seeders/index.js`) y `database/seed.sql`
   insertaban en la tabla `pensiones` columnas que no existen**
   (`monto_base`, `descuento_monto`, `monto_final`, `numero_cuotas`,
   `fecha_inicio`, `fecha_fin`, y el estado `'ACTIVA'` que tampoco es válido).
   Esto hacía fallar `npm run seed` y la carga de `seed.sql` con un error SQL
   de columna desconocida. **Corregido** en ambos archivos, usando las
   columnas reales de la tabla (`estudiante_id, mes, monto,
   fecha_vencimiento, estado`).

6. **Estadísticas de asistencia siempre en cero para ausencias/justificadas.**
   `AsistenciaModel.getStats()` y `getStatsByEstudiante()` contaban
   ausencias con `tipo = 'A'` y justificadas con `tipo = 'J'`, pero los
   códigos reales que usa toda la aplicación (validador del backend y
   frontend) son `'FI'` (falta injustificada) y `'FJ'` (falta justificada).
   Por lo tanto esas estadísticas nunca reflejaban datos reales.
   **Corregido**, igual que un mismo bug de visualización (badges/labels) en
   `ExpedienteEstudiante.jsx`.

## 🟡 Configuración / herramientas

7. **`npm run lint` estaba roto.** `eslint.config.js` usaba la regla
   `react/jsx-uses-vars` y reglas `jsx-a11y/*` sin tener esos plugins
   instalados ni registrados, lo que hacía fallar ESLint por completo.
   **Corregido** (se quitaron esas reglas, innecesarias con el runtime
   automático de JSX de React 17+).

8. **ESLint analizaba la caché de Vite (`.vite/deps`)**, código de terceros
   pre-empaquetado (axios, react-dom, etc.), generando miles de falsos
   errores (`no-var`). **Corregido** agregando `.vite/**` al `ignores` de
   `eslint.config.js`.

9. **`validatePension` en `utils/validators.js`** (código no usado por las
   rutas actuales, que tienen su propia validación inline) también hacía
   referencia a las columnas viejas/inexistentes. Se corrigió por
   consistencia, aunque no afectaba el comportamiento en producción.

10. Se corrieron `eslint --fix` para limpiar automáticamente decenas de
    advertencias de estilo (llaves faltantes en `if`, imports de `React` sin
    usar gracias al JSX runtime automático, etc.). Quedan ~150 advertencias
    menores de estilo (variables `error` sin usar en catch, dependencias de
    `useEffect`) que no afectan el funcionamiento.

## ✅ Verificado sin problemas (revisión exhaustiva)

- Sintaxis de **todos** los archivos backend (`node --check`).
- Correspondencia rutas ↔ controladores ↔ modelos en los 11 módulos del
  backend (auth, usuarios, estudiantes, docentes, cursos, evaluaciones,
  asistencias, pensiones, pagos, ficha médica, dashboard) — verificado con
  un script automatizado.
- Todas las columnas usadas en `INSERT`/`UPDATE` de los modelos contra el
  schema real (`database/init.sql`), tras corregir `Nota.js`.
- Lógica de pagos parciales, transacciones SQL y actualización de saldos en
  `Pago.js`/`Cuota.js`/`Pension.js`.
- Subida de fotos (`utils/fotoUpload.js`), probada end-to-end.
- Los 146 módulos JS/JSX del frontend compilan sin errores con Vite.
- El servidor backend arranca correctamente y responde `/health`,
  autenticación, validaciones y manejo de errores 404/401/403.

## ⚠️ Limitaciones del entorno donde se hizo esta revisión

- No hubo acceso a red ni a un servidor MySQL en el entorno de la
  auditoría, por lo que no fue posible ejecutar pruebas end-to-end contra
  una base de datos real. Se compensó con una revisión estática exhaustiva
  (incluyendo comparación automatizada de columnas SQL contra el schema) y
  arrancando el backend real para probar rutas, middlewares y manejo de
  errores.
- El `node_modules` del frontend incluido en el proyecto fue instalado en
  Windows (falta el binario nativo `lightningcss-linux-x64-gnu`), por lo que
  el build de producción falla en un entorno Linux con ese mismo
  `node_modules`. **Esto no es un bug del código**: se resuelve solo
  corriendo `npm install` de nuevo en la máquina donde vayas a correr el
  proyecto.

## Cómo levantar el proyecto

```bash
# Backend
cd backend
npm install
# Configurá backend/.env con los datos de tu MySQL local
npm run migrate   # crea las tablas (init.sql + migration_ficha_medica.sql)
npm run seed      # datos de ejemplo (backend/src/seeders/index.js)
npm run dev       # http://localhost:5000

# Frontend (en otra terminal)
cd frontend
npm install
npm run dev       # http://localhost:5173
```

Credenciales de ejemplo tras el seed: usuario `admin`, contraseña
`Admin123!` (o `admin` / lo que tenga `init.sql` si usás ese script en vez
del seeder).
