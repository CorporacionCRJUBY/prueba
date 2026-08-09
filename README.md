# Academix Portal

Sistema de gestión educativa (ERP Colegio) — frontend en React (Vite) + backend en Node/Express + MySQL.

## Arquitectura de despliegue

GitHub Pages **solo sirve archivos estáticos**: no puede ejecutar el backend
Node/Express ni la base de datos MySQL. Por eso el proyecto se despliega en
dos partes:

| Parte     | Dónde                | Cómo |
|-----------|-----------------------|------|
| Frontend  | GitHub Pages           | Automático vía GitHub Actions (`.github/workflows/deploy-frontend.yml`) |
| Backend   | Render (u otro hosting Node) | Manual, usando `backend/render.yaml` |
| Base de datos | Un proveedor MySQL externo (Render no ofrece MySQL gratis) | Manual |

## 1. Base de datos (MySQL)

Render no tiene MySQL gratuito, así que hay que usar un proveedor externo.
Opciones gratuitas razonables: **Clever Cloud** (MySQL "dev" gratis),
**Aiven** (trial), o **Railway**.

1. Creá la base de datos en el proveedor elegido.
2. Ejecutá `database/init.sql` para crear las tablas y luego
   `database/seed.sql` si querés datos de ejemplo (podés usar
   `cd backend && npm run migrate` / `npm run seed`, o el cliente de
   línea de comandos de MySQL).
3. Guardá host, puerto, usuario, contraseña y nombre de la base — los vas
   a necesitar en el paso 2.

## 2. Backend en Render

1. Entrá a Render → **New > Blueprint** y apuntá a este repositorio (usa
   `backend/render.yaml`), o creá un **Web Service** manual con:
   - Root directory: `backend`
   - Build command: `npm install`
   - Start command: `npm start`
   - Health check path: `/health`
2. Configurá las variables de entorno (Environment) en Render:
   - `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` → datos del paso 1
   - `DB_SSL=true` (la mayoría de los proveedores gratuitos lo exigen)
   - `JWT_SECRET` → un valor propio y secreto (Render puede generarlo)
   - `CORS_ORIGINS=https://TUUSUARIO.github.io` → el dominio real de tu
     GitHub Pages (sin la ruta `/Academix`, solo el dominio)
3. Desplegá y comprobá `https://tu-backend.onrender.com/health` — debe
   responder `{"success":true,"status":"OK",...}`.

   Nota: en el plan free de Render el servicio "duerme" tras un rato de
   inactividad; la primera petición después de dormir puede tardar ~30-60s.

## 3. Frontend en GitHub Pages

1. En el repositorio de GitHub: **Settings > Pages > Build and deployment
   > Source** → elegí **GitHub Actions**.
2. En **Settings > Secrets and variables > Actions > Variables** creá:
   - `VITE_API_URL` = `https://tu-backend.onrender.com/api`
   - `VITE_WS_URL` = `wss://tu-backend.onrender.com`
3. Hacé push a `main`/`master` — el workflow
   `.github/workflows/deploy-frontend.yml` compila `frontend/` y publica
   `frontend/dist` automáticamente en GitHub Pages.
4. El sitio queda en `https://TUUSUARIO.github.io/Academix/`.

## Desarrollo local

```bash
# Backend
cd backend
cp .env.example .env   # completá con tus datos de MySQL local
npm install
npm run dev             # http://localhost:5000

# Frontend
cd frontend
npm install
npm run dev              # http://localhost:5173 (usa proxy /api hacia el backend local)
```

## ⚠️ Importante: seguridad

Este repositorio tenía comprometidos `backend/.env` (con contraseña de
base de datos y `JWT_SECRET` reales) y `backend/node_modules` subidos al
control de versiones. Ambos fueron removidos del tracking y agregados al
`.gitignore`. **Si este repo es público, considerá esos valores
comprometidos y cambialos** (nueva contraseña de base de datos, nuevo
`JWT_SECRET`), ya que cualquiera pudo verlos en el historial de commits.
