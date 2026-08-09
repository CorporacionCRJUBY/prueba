# ACADEMIX 2.0 — Demo ERP Educativo

## 🌐 URL Pública del Demo

**https://sites.super.myninja.ai/cfac7330-fba2-4ae2-8852-873f2ec3a168/93f01cc9/index.html**

## 🔐 Credenciales de Acceso

| Rol | Usuario | Contraseña |
|-----|---------|------------|
| SUPER_ADMIN | superadmin | Admin123! |
| ADMIN | admin | Admin123! |
| COORDINADOR | coordinador | Admin123! |
| SECRETARIA | secretaria | Admin123! |
| DIRECTOR | director | Director123! |
| DOCENTE | docente | Docente123! |
| DOCENTE | docente2 | Docente123! |
| ESTUDIANTE | estudiante | Estudiante123! |

## 📋 Módulos Disponibles

- **Dashboard**: Panel general con métricas, gráficos y actividades recientes
- **Estudiantes**: CRUD completo de estudiantes con código autogenerado, búsqueda y expediente integral
- **Docentes**: Módulo unificado de docentes con dos pestañas:
  - **Lista**: Gestión de docentes con especialidades y cursos asignados
  - **Asignación**: Planilla para asignar docentes a grupos/cursos para calificación de notas — vista por cursos y vista por docentes con carga académica, filtros y búsqueda
- **Cursos**: Catálogo de cursos por grado y docente
- **Evaluaciones**: Gestión de evaluaciones con registro de notas
- **Asistencias**: Módulo unificado de asistencias con dos pestañas:
  - **Planilla por Grupo**: Planilla dinámica por grupo/curso — registro masivo de asistencia con estadísticas en tiempo real, botones rápidos de marcado, observaciones por estudiante y bloqueo de fechas ya registradas
  - **Historial**: Historial completo de asistencias por estudiante con filtros por fecha y estado (Presente, Tardanza, Falta Justificada/Injustificada)
- **Pensiones**: Gestión de pensiones con cuotas, estados (PAGADA, VENCIDA, PENDIENTE)
- **Pagos**: Registro de pagos con métodos y estados
- **Mi Perfil**: Página de perfil universal para todos los roles con información personal y cambio de contraseña

### 📄 Expediente del Estudiante

El expediente de cada estudiante es una vista integral que incluye:

- **Información Personal ampliada**: Datos básicos, lugar de nacimiento, nacionalidad, idioma del domicilio y datos académicos (grado, sección)
- **Información Familiar y Encargado**: 
  - Sección destacada de **Encargado/Apoderado** con identificación visual del responsable designado, parentesco (Padre, Madre, Abuelo, Tío, Hermano, Tutor Legal, Otro), teléfono, email, tipo y número de documento, ocupación y dirección
  - Información del **Padre**: nombre, apellidos, teléfono, email, ocupación
  - Información de la **Madre**: nombre, apellidos, teléfono, email, ocupación
  - Observaciones generales
- **Horario del Estudiante**: Cuadrícula semanal (Lunes a Viernes) con bloques de clase que muestran hora, curso, aula y docente. Permite crear, editar y eliminar horarios mediante un formulario modal con selección de curso, día, hora de inicio/fin, aula y docente
- **Información Médica**: Ficha médica del estudiante
- **Información Académica**: Notas, asistencias, pensiones y pagos asociados

## 🏗️ Arquitectura

### Backend (Node.js/Express + MySQL)
- **Puerto**: 3000
- **Base de datos**: MariaDB 10.11 (MySQL-compatible) — `erp_colegio_demo`
- **Usuario MySQL**: `ADMIN`
- **Contraseña**: `J-Admin-Crfenix123`
- **Autenticación**: JWT con expiración de 7 días
- **Seguridad**: Helmet, CORS, compresión, rate limiting
- **15 tablas**: usuarios, grados, secciones, estudiantes, docentes, cursos, evaluaciones, notas, asistencias, horarios, pensiones, cuotas, pagos, fichas_medicas, auditoria
- Al iniciar el servidor, crea automáticamente el schema y pobla datos demo si la base está vacía

### Frontend (React 19 + Vite 8)
- **Build**: Single-file HTML (vite-plugin-singlefile) — todo inline en un index.html
- **API**: axios con browserAdapter (SQLite WASM en el navegador)
- **Routing**: React Router 7 (HashRouter)
- **Notificaciones**: react-hot-toast
- **La demo pública funciona 100% en el navegador** usando SQLite (sql.js/WASM) — no requiere backend

### Datos Demo
- 8 usuarios (todos los roles)
- 11 grados (1° Primaria — 5° Secundaria)
- 8 secciones
- 7 docentes
- 12+ estudiantes con información familiar y encargado
- 8 cursos
- 5 evaluaciones
- 13 notas
- 13 asistencias
- 15 bloques de horario (distribuidos en 5 días)
- 10 pensiones (con 10 cuotas cada una = 100 cuotas)
- 36 pagos
- 4 fichas médicas

## 🚀 Cómo Ejecutar Localmente con Backend MySQL

```bash
# 1. Iniciar MariaDB
sudo service mariadb start

# 2. Crear base de datos y usuario
mysql -u root -e "
  CREATE DATABASE IF NOT EXISTS erp_colegio_demo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  CREATE USER IF NOT EXISTS 'ADMIN'@'%' IDENTIFIED BY 'J-Admin-Crfenix123';
  GRANT ALL PRIVILEGES ON erp_colegio_demo.* TO 'ADMIN'@'%';
  FLUSH PRIVILEGES;
"

# 3. El archivo .env ya está configurado con:
#    DB_USER=ADMIN
#    DB_PASSWORD=J-Admin-Crfenix123
#    DB_NAME=erp_colegio_demo

# 4. Levantar el backend (sirve API + frontend en puerto 3000)
cd backend
npm install
npm start

# 5. Acceder a http://localhost:3000
#    El servidor crea automáticamente las tablas y pobla datos demo
```

### Variables de entorno (.env)

```
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=ADMIN
DB_PASSWORD=J-Admin-Crfenix123
DB_NAME=erp_colegio_demo
```

## 📦 Estructura del Proyecto

```
ACADEMIX/
├── backend/          # API Node.js/Express + MySQL
├── frontend/         # App React 19 + Vite 8
│   ├── src/
│   │   ├── api/      # axios adapter + SQLite WASM (browserDb.js, browserApi.js)
│   │   ├── components/  # Componentes UI reutilizables
│   │   ├── pages/    # Páginas por rol
│   │   └── App.jsx   # Router principal
│   └── dist/         # Build single-file (index.html)
├── DEMO_README.md    # Este archivo
└── todo_mejoras.md   # Lista de mejoras
```

## ✨ Mejoras Recientes

1. **Módulo de Asistencias unificado**: Se combinaron "Asistencias" y "Planilla de Asistencias" en un solo módulo con pestañas Planilla por Grupo e Historial
2. **Módulo de Docentes unificado**: Se combinaron "Docentes" y "Asignación de Docentes" en un solo módulo con pestañas Lista y Asignación
3. **Expediente ampliado**: Información personal ampliada (lugar de nacimiento, nacionalidad, idioma)
4. **Información familiar**: Datos del padre, madre y encargado/apoderado con identificación del responsable
5. **Horarios en el expediente**: Cuadrícula semanal con CRUD completo de bloques de clase
