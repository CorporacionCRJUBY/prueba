/**
 * ============================================
 * MOCK API ADAPTER - CLIENT-SIDE MOCK
 * ============================================
 * Intercepta todas las peticiones axios y devuelve
 * datos simulados (mock) para que la app funcione
 * como sitio estático sin backend.
 *
 * Los datos provienen del mock original del backend
 * (backend/src/config/database.js + controllers).
 */

// ============================================================
// USUARIOS MOCK (con contraseñas en texto plano para validación)
// ============================================================
const MOCK_USERS = {
  admin: {
    id: 1,
    username: 'admin',
    email: 'admin@academix.com',
    nombres: 'Admin',
    apellidos: 'Mock',
    rol: 'ADMIN',
    activo: 1,
    password: 'Admin123!',
    ultimo_login: new Date().toISOString(),
  },
  director: {
    id: 2,
    username: 'director',
    email: 'director@academix.com',
    nombres: 'Director',
    apellidos: 'Demo',
    rol: 'DIRECTOR',
    activo: 1,
    password: 'Director123!',
    ultimo_login: new Date().toISOString(),
  },
  docente: {
    id: 3,
    username: 'docente',
    email: 'docente@academix.com',
    nombres: 'Jorge',
    apellidos: 'Gomez',
    rol: 'DOCENTE',
    activo: 1,
    password: 'Docente123!',
    ultimo_login: new Date().toISOString(),
  },
  superadmin: {
    id: 4,
    username: 'superadmin',
    email: 'superadmin@academix.com',
    nombres: 'Super',
    apellidos: 'Admin',
    rol: 'SUPERADMIN',
    activo: 1,
    password: 'Admin123!',
    ultimo_login: new Date().toISOString(),
  },
};

// ============================================================
// DATOS MOCK (idénticos al backend)
// ============================================================
const MOCK_DATA = {
  estudiantes: [
    { id: 1, codigo: 'EST001', nombres: 'Carlos Andrés', apellidos: 'Perez Gomez', grado_nombre: '3ro Secundaria', seccion_letra: 'A', estado: 'ACTIVO', email: 'carlos.perez@student.com', telefono: '987654321', fecha_nacimiento: '2011-05-14' },
    { id: 2, codigo: 'EST002', nombres: 'Maria Fernanda', apellidos: 'Lopez Silva', grado_nombre: '3ro Secundaria', seccion_letra: 'A', estado: 'ACTIVO', email: 'maria.lopez@student.com', telefono: '987654322', fecha_nacimiento: '2011-08-22' },
    { id: 3, codigo: 'EST003', nombres: 'Juan Diego', apellidos: 'Garcia Torres', grado_nombre: '4to Secundaria', seccion_letra: 'B', estado: 'ACTIVO', email: 'juan.garcia@student.com', telefono: '987654323', fecha_nacimiento: '2010-02-10' },
    { id: 4, codigo: 'EST004', nombres: 'Lucia', apellidos: 'Ramirez Paz', grado_nombre: '1ro Secundaria', seccion_letra: 'C', estado: 'INACTIVO', email: 'lucia.ramirez@student.com', telefono: '987654324', fecha_nacimiento: '2013-11-05' },
    { id: 5, codigo: 'EST005', nombres: 'Pedro', apellidos: 'Castillo Ruiz', grado_nombre: '5to Secundaria', seccion_letra: 'A', estado: 'ACTIVO', email: 'pedro.castillo@student.com', telefono: '987654325', fecha_nacimiento: '2009-07-30' },
    { id: 6, codigo: 'EST006', nombres: 'Ana Sofia', apellidos: 'Vargas Diaz', grado_nombre: '2do Secundaria', seccion_letra: 'B', estado: 'ACTIVO', email: 'ana.vargas@student.com', telefono: '987654326', fecha_nacimiento: '2012-04-18' },
    { id: 7, codigo: 'EST007', nombres: 'Luis', apellidos: 'Mendoza Castro', grado_nombre: '3ro Secundaria', seccion_letra: 'B', estado: 'RETIRADO', email: 'luis.mendoza@student.com', telefono: '987654327', fecha_nacimiento: '2011-09-12' },
    { id: 8, codigo: 'EST008', nombres: 'Camila', apellidos: 'Rojas Peña', grado_nombre: '4to Secundaria', seccion_letra: 'A', estado: 'ACTIVO', email: 'camila.rojas@student.com', telefono: '987654328', fecha_nacimiento: '2010-12-25' },
  ],
  docentes: [
    { id: 1, codigo: 'DOC001', nombres: 'Jorge Luis', apellidos: 'Gomez', especialidad: 'Matemáticas', estado: 'ACTIVO', email: 'jorge.gomez@academix.com', telefono: '912345671', fecha_contratacion: '2018-03-01' },
    { id: 2, codigo: 'DOC002', nombres: 'Ana Maria', apellidos: 'Martinez', especialidad: 'Historia', estado: 'ACTIVO', email: 'ana.martinez@academix.com', telefono: '912345672', fecha_contratacion: '2019-03-01' },
    { id: 3, codigo: 'DOC003', nombres: 'Carlos', apellidos: 'Vargas', especialidad: 'Ciencias', estado: 'INACTIVO', email: 'carlos.vargas@academix.com', telefono: '912345673', fecha_contratacion: '2020-03-01' },
    { id: 4, codigo: 'DOC004', nombres: 'Sofia', apellidos: 'Reyes', especialidad: 'Lenguaje', estado: 'ACTIVO', email: 'sofia.reyes@academix.com', telefono: '912345674', fecha_contratacion: '2021-03-01' },
    { id: 5, codigo: 'DOC005', nombres: 'Miguel', apellidos: 'Torres', especialidad: 'Educación Física', estado: 'ACTIVO', email: 'miguel.torres@academix.com', telefono: '912345675', fecha_contratacion: '2015-03-01' },
  ],
  cursos: [
    { id: 1, codigo: 'CUR001', nombre: 'Álgebra', horas_semanales: 4, grado_nombre: '3ro Secundaria', docente_nombre: 'Jorge', docente_apellidos: 'Gomez', estado: 'ACTIVO' },
    { id: 2, codigo: 'CUR002', nombre: 'Historia Universal', horas_semanales: 3, grado_nombre: '3ro Secundaria', docente_nombre: 'Ana', docente_apellidos: 'Martinez', estado: 'ACTIVO' },
    { id: 3, codigo: 'CUR003', nombre: 'Biología', horas_semanales: 4, grado_nombre: '4to Secundaria', docente_nombre: 'Carlos', docente_apellidos: 'Vargas', estado: 'ACTIVO' },
    { id: 4, codigo: 'CUR004', nombre: 'Literatura', horas_semanales: 5, grado_nombre: '5to Secundaria', docente_nombre: 'Sofia', docente_apellidos: 'Reyes', estado: 'ACTIVO' },
    { id: 5, codigo: 'CUR005', nombre: 'Geometría', horas_semanales: 4, grado_nombre: '1ro Secundaria', docente_nombre: 'Jorge', docente_apellidos: 'Gomez', estado: 'ACTIVO' },
  ],
  asistencias: [
    { id: 1, fecha: new Date().toISOString().split('T')[0], tipo: 'P', estudiante_nombres: 'Carlos', estudiante_apellidos: 'Perez', curso_nombre: 'Álgebra', justificacion: '' },
    { id: 2, fecha: new Date().toISOString().split('T')[0], tipo: 'FI', estudiante_nombres: 'Maria', estudiante_apellidos: 'Lopez', curso_nombre: 'Álgebra', justificacion: '' },
    { id: 3, fecha: new Date().toISOString().split('T')[0], tipo: 'T', estudiante_nombres: 'Juan', estudiante_apellidos: 'Garcia', curso_nombre: 'Biología', justificacion: 'Problemas de transporte' },
    { id: 4, fecha: new Date(Date.now() - 86400000).toISOString().split('T')[0], tipo: 'P', estudiante_nombres: 'Pedro', estudiante_apellidos: 'Castillo', curso_nombre: 'Literatura', justificacion: '' },
    { id: 5, fecha: new Date(Date.now() - 86400000).toISOString().split('T')[0], tipo: 'FJ', estudiante_nombres: 'Ana Sofia', estudiante_apellidos: 'Vargas', curso_nombre: 'Geometría', justificacion: 'Cita médica' },
  ],
  pensiones: [
    { id: 1, estudiante_id: 1, anio_escolar: 2024, monto_total: 1000, estado: 'PENDIENTE', estudiante_nombres: 'Carlos Andrés', estudiante_apellidos: 'Perez Gomez', pagadas: 2, pendientes: 8, vencidas: 1, total_pagado: 200, total_pendiente: 800 },
    { id: 2, estudiante_id: 2, anio_escolar: 2024, monto_total: 1000, estado: 'AL_DIA', estudiante_nombres: 'Maria Fernanda', estudiante_apellidos: 'Lopez Silva', pagadas: 5, pendientes: 5, vencidas: 0, total_pagado: 500, total_pendiente: 500 },
    { id: 3, estudiante_id: 3, anio_escolar: 2024, monto_total: 1200, estado: 'ATRASADO', estudiante_nombres: 'Juan Diego', estudiante_apellidos: 'Garcia Torres', pagadas: 1, pendientes: 9, vencidas: 3, total_pagado: 120, total_pendiente: 1080 },
    { id: 4, estudiante_id: 5, anio_escolar: 2024, monto_total: 1500, estado: 'PAGADO', estudiante_nombres: 'Pedro', estudiante_apellidos: 'Castillo Ruiz', pagadas: 10, pendientes: 0, vencidas: 0, total_pagado: 1500, total_pendiente: 0 },
  ],
  pagos: [
    { id: 1, numero_recibo: 'REC-001', monto: 150, metodo_pago: 'EFECTIVO', estado: 'COMPLETADO', fecha_pago: new Date().toISOString(), estudiante_nombres: 'Carlos', estudiante_apellidos: 'Perez' },
    { id: 2, numero_recibo: 'REC-002', monto: 100, metodo_pago: 'TRANSFERENCIA', estado: 'COMPLETADO', fecha_pago: new Date(Date.now() - 86400000).toISOString(), estudiante_nombres: 'Maria', estudiante_apellidos: 'Lopez' },
    { id: 3, numero_recibo: 'REC-003', monto: 200, metodo_pago: 'TARJETA', estado: 'PENDIENTE', fecha_pago: new Date(Date.now() - 172800000).toISOString(), estudiante_nombres: 'Juan', estudiante_apellidos: 'Garcia' },
    { id: 4, numero_recibo: 'REC-004', monto: 1500, metodo_pago: 'TRANSFERENCIA', estado: 'COMPLETADO', fecha_pago: new Date(Date.now() - 259200000).toISOString(), estudiante_nombres: 'Pedro', estudiante_apellidos: 'Castillo' },
  ],
  evaluaciones: [
    { id: 1, titulo: 'Examen Parcial 1', fecha: new Date().toISOString().split('T')[0], tipo: 'EXAMEN', curso_nombre: 'Álgebra', estado: 'PROGRAMADA', peso: 30 },
    { id: 2, titulo: 'Práctica 1', fecha: new Date(Date.now() - 86400000 * 5).toISOString().split('T')[0], tipo: 'PRACTICA', curso_nombre: 'Historia Universal', estado: 'CALIFICADA', peso: 10 },
    { id: 3, titulo: 'Proyecto Final', fecha: new Date(Date.now() + 86400000 * 15).toISOString().split('T')[0], tipo: 'PROYECTO', curso_nombre: 'Biología', estado: 'PROGRAMADA', peso: 40 },
    { id: 4, titulo: 'Examen Sustitutorio', fecha: new Date(Date.now() + 86400000 * 20).toISOString().split('T')[0], tipo: 'EXAMEN', curso_nombre: 'Literatura', estado: 'BORRADOR', peso: 100 },
  ],
  usuarios: [
    { id: 1, username: 'admin', email: 'admin@academix.com', nombres: 'Admin', apellidos: 'Mock', rol: 'ADMIN', activo: 1, ultimo_login: new Date().toISOString() },
    { id: 2, username: 'director', email: 'director@academix.com', nombres: 'Director', apellidos: 'Demo', rol: 'DIRECTOR', activo: 1, ultimo_login: new Date().toISOString() },
    { id: 3, username: 'docente', email: 'docente@academix.com', nombres: 'Jorge', apellidos: 'Gomez', rol: 'DOCENTE', activo: 1, ultimo_login: new Date().toISOString() },
  ],
};

// ============================================================
// STATS MOCK
// ============================================================
const MOCK_STATS = {
  estudiantes: { total: 1250, activos: 1200, inactivos: 10, egresados: 40, retirados: 0 },
  docentes: { total: 45, activos: 43, inactivos: 2 },
  cursos: { total: 85, total_horas: 1250 },
  pagos: { total: 450, completados: 400, pendientes: 45, cancelados: 5, total_monto: 150000, total_pagado: 125000, total_pendiente: 25000 },
  asistencias: { total: 1200, presentes: 1150, ausentes: 30, tardanzas: 15, justificados: 5 },
  pensiones: { total: 40, pagadas: 20, pendientes: 15, vencidas: 5, total_pagado: 20000, total_pendiente: 8000 },
  evaluaciones: { total: 30, programadas: 15, calificadas: 10, borrador: 5 },
};

// ============================================================
// DASHBOARD MOCK (idéntico al backend)
// ============================================================
const MOCK_DASHBOARD = {
  general: {
    estudiantes: { total: 1250, activos: 1200, inactivos: 10, egresados: 40, retirados: 0 },
    docentes: { total: 45, activos: 43, inactivos: 2 },
    cursos: { total: 85, total_horas: 1250 },
    pagos: { total: 450, completados: 400, pendientes: 45, cancelados: 5, total_monto: 150000, total_pagado: 125000, total_pendiente: 25000 },
    asistencias: { total: 1200, presentes: 1150, ausentes: 30, tardanzas: 15, justificados: 5 },
  },
  academic: {
    estudiantes_por_grado: [
      { grado: '1ro Secundaria', total: 250 },
      { grado: '2do Secundaria', total: 240 },
      { grado: '3ro Secundaria', total: 235 },
      { grado: '4to Secundaria', total: 220 },
      { grado: '5to Secundaria', total: 255 },
    ],
    rendimiento_general: { promedio: 15.5, aprobados: 1100, desaprobados: 100 },
    asistencias_recientes: [
      { fecha: new Date().toISOString().split('T')[0], presentes: 1150, ausentes: 50 },
      { fecha: new Date(Date.now() - 86400000).toISOString().split('T')[0], presentes: 1160, ausentes: 40 },
      { fecha: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0], presentes: 1140, ausentes: 60 },
    ],
  },
  financial: {
    ingresos_mensuales: [
      { mes: 'Ene', total: 15000 },
      { mes: 'Feb', total: 18000 },
      { mes: 'Mar', total: 25000 },
      { mes: 'Abr', total: 22000 },
      { mes: 'May', total: 20000 },
      { mes: 'Jun', total: 24000 },
    ],
    cartera: { total_pendientes: 45, total_pendiente: 25000, vencidas: 10, total_vencido: 5000 },
    pagos_recientes: [
      { id: 1, fecha: new Date().toISOString().split('T')[0], estudiante: 'Juan Perez', monto: 150, estado: 'COMPLETADO' },
      { id: 2, fecha: new Date().toISOString().split('T')[0], estudiante: 'Maria Garcia', monto: 150, estado: 'COMPLETADO' },
      { id: 3, fecha: new Date(Date.now() - 86400000).toISOString().split('T')[0], estudiante: 'Carlos Lopez', monto: 150, estado: 'PENDIENTE' },
    ],
  },
};

// ============================================================
// GENERADOR DE TOKEN MOCK (formato JWT-like)
// ============================================================
function generateMockToken(user) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({
    id: user.id,
    username: user.username,
    rol: user.rol,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 86400,
  }));
  const signature = btoa('mock-signature-' + user.id);
  return `${header}.${payload}.${signature}`;
}

// ============================================================
// ROUTER MOCK - procesa la URL y devuelve la respuesta
// ============================================================
function delay(ms = 200) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findUserByLogin(login) {
  const key = login.toLowerCase();
  if (MOCK_USERS[key]) return MOCK_USERS[key];
  // buscar por email
  for (const u of Object.values(MOCK_USERS)) {
    if (u.email.toLowerCase() === key) return u;
  }
  return null;
}

async function handleRequest(config) {
  const method = (config.method || 'get').toLowerCase();
  // url puede ser relativa ("/auth/login") o absoluta
  let url = config.url || '';
  // Quitar query string
  const queryIndex = url.indexOf('?');
  let queryString = '';
  if (queryIndex !== -1) {
    queryString = url.substring(queryIndex + 1);
    url = url.substring(0, queryIndex);
  }
  // Quitar baseURL prefix si está presente
  const baseURL = config.baseURL || '';
  if (baseURL && url.startsWith(baseURL)) {
    url = url.substring(baseURL.length);
  }
  // Quitar /api prefix
  if (url.startsWith('/api')) url = url.substring(4);
  if (!url.startsWith('/')) url = '/' + url;

  // Quitar slash final
  if (url.length > 1 && url.endsWith('/')) url = url.slice(0, -1);

  const parts = url.split('/').filter(Boolean); // ej: ["auth","login"]

  await delay(150 + Math.random() * 150);

  // ============================================================
  // AUTH
  // ============================================================
  if (parts[0] === 'auth') {
    if (parts[1] === 'login' && method === 'post') {
      const { username, password } = config.data ? JSON.parse(config.data) : {};
      const user = findUserByLogin(username || '');
      if (!user || user.password !== password) {
        const err = new Error('Credenciales inválidas');
        err.response = { status: 401, data: { success: false, message: 'Credenciales inválidas' } };
        throw err;
      }
      const { password: _, ...userData } = user;
      const token = generateMockToken(user);
      return {
        success: true,
        data: { user: userData, token, refreshToken: token + '-refresh' },
      };
    }
    if (parts[1] === 'me' && method === 'get') {
      // Devolver usuario admin por defecto (el token mock lleva el id)
      const token = (config.headers?.Authorization || '').replace('Bearer ', '');
      let userId = 1;
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        userId = payload.id || 1;
      } catch (e) {}
      const user = Object.values(MOCK_USERS).find((u) => u.id === userId) || MOCK_USERS.admin;
      const { password: _, ...userData } = user;
      return { success: true, data: userData };
    }
    if (parts[1] === 'logout') {
      return { success: true, message: 'Sesión cerrada exitosamente' };
    }
    if (parts[1] === 'register' && method === 'post') {
      return { success: true, data: { id: 99, ...(JSON.parse(config.data || '{}')) }, message: 'Usuario creado exitosamente' };
    }
    if (parts[1] === 'change-password') {
      return { success: true, message: 'Contraseña actualizada exitosamente' };
    }
  }

  // ============================================================
  // HEALTH
  // ============================================================
  if (parts[0] === 'health') {
    return { success: true, status: 'OK', timestamp: new Date().toISOString(), uptime: 999, database: 'connected (mock)' };
  }

  // ============================================================
  // DASHBOARD
  // ============================================================
  if (parts[0] === 'dashboard') {
    if (parts[1] === 'general') return { success: true, data: MOCK_DASHBOARD.general };
    if (parts[1] === 'academic') return { success: true, data: MOCK_DASHBOARD.academic };
    if (parts[1] === 'financial') return { success: true, data: MOCK_DASHBOARD.financial };
  }

  // ============================================================
  // ESTUDIANTES
  // ============================================================
  if (parts[0] === 'estudiantes') {
    if (parts[1] === 'stats') return { success: true, data: MOCK_STATS.estudiantes };
    if (parts[1] === undefined) {
      // GET /estudiantes - lista con paginación
      let data = [...MOCK_DATA.estudiantes];
      // aplicar filtros básicos de query
      const params = new URLSearchParams(queryString);
      const search = params.get('search');
      const estado = params.get('estado');
      if (search) {
        const s = search.toLowerCase();
        data = data.filter((e) => (e.nombres + ' ' + e.apellidos + ' ' + e.codigo).toLowerCase().includes(s));
      }
      if (estado) data = data.filter((e) => e.estado === estado);
      const total = data.length;
      const page = parseInt(params.get('page') || '1');
      const limit = parseInt(params.get('limit') || '20');
      const start = (page - 1) * limit;
      data = data.slice(start, start + limit);
      return {
        success: true,
        data,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      };
    }
    // /estudiantes/:id
    const id = parseInt(parts[1]);
    if (id && parts[2] === 'expediente') {
      const est = MOCK_DATA.estudiantes.find((e) => e.id === id);
      return {
        success: true,
        data: {
          estudiante: est,
          asistencias: MOCK_DATA.asistencias.filter((a) => a.estudiante_nombres === est?.nombres),
          pagos: MOCK_DATA.pagos.filter((p) => p.estudiante_nombres === est?.nombres),
          evaluaciones: MOCK_DATA.evaluaciones,
        },
      };
    }
    if (id) {
      const est = MOCK_DATA.estudiantes.find((e) => e.id === id);
      if (est) return { success: true, data: est };
      const err = new Error('Estudiante no encontrado');
      err.response = { status: 404, data: { success: false, message: 'Estudiante no encontrado' } };
      throw err;
    }
    // POST (create) - devolver el nuevo estudiante
    if (method === 'post') {
      return { success: true, data: { id: 100, ...(JSON.parse(config.data || '{}')) }, message: 'Estudiante creado exitosamente' };
    }
  }

  // ============================================================
  // DOCENTES
  // ============================================================
  if (parts[0] === 'docentes') {
    if (parts[1] === 'stats') return { success: true, data: MOCK_STATS.docentes };
    if (parts[1] === undefined) {
      let data = [...MOCK_DATA.docentes];
      const params = new URLSearchParams(queryString);
      const search = params.get('search');
      const estado = params.get('estado');
      if (search) {
        const s = search.toLowerCase();
        data = data.filter((d) => (d.nombres + ' ' + d.apellidos + ' ' + d.codigo).toLowerCase().includes(s));
      }
      if (estado) data = data.filter((d) => d.estado === estado);
      return { success: true, data, count: data.length };
    }
    const id = parseInt(parts[1]);
    if (id && parts[2] === 'cursos') {
      return { success: true, data: MOCK_DATA.cursos.filter((c) => c.docente_nombre === MOCK_DATA.docentes.find((d) => d.id === id)?.nombres) };
    }
    if (id) {
      const doc = MOCK_DATA.docentes.find((d) => d.id === id);
      if (doc) return { success: true, data: doc };
      const err = new Error('Docente no encontrado');
      err.response = { status: 404, data: { success: false, message: 'Docente no encontrado' } };
      throw err;
    }
    if (method === 'post') {
      return { success: true, data: { id: 100, ...(JSON.parse(config.data || '{}')) }, message: 'Docente creado exitosamente' };
    }
  }

  // ============================================================
  // CURSOS
  // ============================================================
  if (parts[0] === 'cursos') {
    if (parts[1] === undefined) {
      return { success: true, data: MOCK_DATA.cursos, count: MOCK_DATA.cursos.length };
    }
    const id = parseInt(parts[1]);
    if (id && parts[2] === 'estudiantes') {
      return { success: true, data: MOCK_DATA.estudiantes };
    }
    if (id) {
      const cur = MOCK_DATA.cursos.find((c) => c.id === id);
      if (cur) return { success: true, data: cur };
      const err = new Error('Curso no encontrado');
      err.response = { status: 404, data: { success: false, message: 'Curso no encontrado' } };
      throw err;
    }
    if (method === 'post') {
      return { success: true, data: { id: 100, ...(JSON.parse(config.data || '{}')) }, message: 'Curso creado exitosamente' };
    }
  }

  // ============================================================
  // ASISTENCIAS
  // ============================================================
  if (parts[0] === 'asistencias') {
    if (parts[1] === 'stats') return { success: true, data: MOCK_STATS.asistencias };
    if (parts[1] === 'masivo' && method === 'post') {
      return { success: true, message: 'Asistencias registradas masivamente', data: { count: 25 } };
    }
    if (parts[1] === undefined) {
      return { success: true, data: MOCK_DATA.asistencias, count: MOCK_DATA.asistencias.length };
    }
    const id = parseInt(parts[1]);
    if (id) {
      const asis = MOCK_DATA.asistencias.find((a) => a.id === id);
      if (asis) return { success: true, data: asis };
      const err = new Error('Asistencia no encontrada');
      err.response = { status: 404, data: { success: false, message: 'Asistencia no encontrada' } };
      throw err;
    }
    if (method === 'post') {
      return { success: true, data: { id: 100, ...(JSON.parse(config.data || '{}')) }, message: 'Asistencia registrada exitosamente' };
    }
  }

  // ============================================================
  // PENSIONES
  // ============================================================
  if (parts[0] === 'pensiones') {
    if (parts[1] === undefined) {
      return { success: true, data: MOCK_DATA.pensiones, count: MOCK_DATA.pensiones.length };
    }
    const id = parseInt(parts[1]);
    if (id && parts[2] === 'cuotas') {
      return {
        success: true,
        data: Array.from({ length: 10 }, (_, i) => ({
          id: i + 1,
          pension_id: id,
          mes: i + 1,
          monto: 100,
          estado: i < 2 ? 'PAGADA' : i === 9 ? 'VENCIDA' : 'PENDIENTE',
          fecha_vencimiento: new Date(Date.now() + i * 86400000 * 30).toISOString().split('T')[0],
        })),
      };
    }
    if (id && parts[2] === 'generar-cuotas') {
      return { success: true, message: 'Cuotas generadas exitosamente', data: { count: 10 } };
    }
    if (id) {
      const pen = MOCK_DATA.pensiones.find((p) => p.id === id);
      if (pen) return { success: true, data: pen };
      const err = new Error('Pensión no encontrada');
      err.response = { status: 404, data: { success: false, message: 'Pensión no encontrada' } };
      throw err;
    }
    if (method === 'post') {
      return { success: true, data: { id: 100, ...(JSON.parse(config.data || '{}')) }, message: 'Pensión creada exitosamente' };
    }
  }

  // ============================================================
  // PAGOS
  // ============================================================
  if (parts[0] === 'pagos') {
    if (parts[1] === 'stats') return { success: true, data: MOCK_STATS.pagos };
    if (parts[1] === undefined) {
      return { success: true, data: MOCK_DATA.pagos, count: MOCK_DATA.pagos.length };
    }
    const id = parseInt(parts[1]);
    if (id) {
      const pag = MOCK_DATA.pagos.find((p) => p.id === id);
      if (pag) return { success: true, data: pag };
      const err = new Error('Pago no encontrado');
      err.response = { status: 404, data: { success: false, message: 'Pago no encontrado' } };
      throw err;
    }
    if (method === 'post') {
      return { success: true, data: { id: 100, numero_recibo: 'REC-' + Date.now(), ...(JSON.parse(config.data || '{}')) }, message: 'Pago registrado exitosamente' };
    }
  }

  // ============================================================
  // EVALUACIONES
  // ============================================================
  if (parts[0] === 'evaluaciones') {
    if (parts[1] === undefined) {
      return { success: true, data: MOCK_DATA.evaluaciones, count: MOCK_DATA.evaluaciones.length };
    }
    const id = parseInt(parts[1]);
    if (id && parts[2] === 'notas') {
      return {
        success: true,
        data: MOCK_DATA.estudiantes.map((e) => ({
          estudiante_id: e.id,
          estudiante_nombres: e.nombres,
          estudiante_apellidos: e.apellidos,
          nota: Math.floor(Math.random() * 6) + 14,
          estado: 'CALIFICADA',
        })),
      };
    }
    if (id && parts[2] === 'publicar') {
      return { success: true, message: 'Evaluación publicada exitosamente' };
    }
    if (id) {
      const ev = MOCK_DATA.evaluaciones.find((e) => e.id === id);
      if (ev) return { success: true, data: ev };
      const err = new Error('Evaluación no encontrada');
      err.response = { status: 404, data: { success: false, message: 'Evaluación no encontrada' } };
      throw err;
    }
    if (method === 'post') {
      return { success: true, data: { id: 100, ...(JSON.parse(config.data || '{}')) }, message: 'Evaluación creada exitosamente' };
    }
  }

  // ============================================================
  // USUARIOS
  // ============================================================
  if (parts[0] === 'usuarios') {
    if (parts[1] === undefined) {
      return { success: true, data: MOCK_DATA.usuarios, count: MOCK_DATA.usuarios.length };
    }
    const id = parseInt(parts[1]);
    if (id && parts[2] === 'estado' && method === 'patch') {
      return { success: true, message: 'Estado actualizado' };
    }
    if (id) {
      const usr = MOCK_DATA.usuarios.find((u) => u.id === id);
      if (usr) return { success: true, data: usr };
      const err = new Error('Usuario no encontrado');
      err.response = { status: 404, data: { success: false, message: 'Usuario no encontrado' } };
      throw err;
    }
    if (method === 'post') {
      return { success: true, data: { id: 100, ...(JSON.parse(config.data || '{}')) }, message: 'Usuario creado exitosamente' };
    }
  }

  // ============================================================
  // FICHAS MÉDICAS
  // ============================================================
  if (parts[0] === 'fichas-medicas') {
    const id = parseInt(parts[1]);
    if (id) {
      return {
        success: true,
        data: {
          estudiante_id: id,
          tipo_sangre: 'O+',
          alergias: 'Ninguna',
          medicamentos: 'Ninguno',
          contacto_emergencia: '987654321',
          nombre_contacto: 'Tutor',
          observaciones: 'Sin observaciones',
        },
      };
    }
    return { success: true, data: {} };
  }

  // ============================================================
  // FALLBACK - respuesta vacía exitosa
  // ============================================================
  return { success: true, data: [], count: 0 };
}

// ============================================================
// ADAPTADOR AXIOS - intercepta todas las peticiones
// ============================================================
export function setupMockAdapter(axiosInstance) {
  axiosInstance.defaults.adapter = async (config) => {
    try {
      const data = await handleRequest(config);
      return {
        data,
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
        config,
        request: {},
      };
    } catch (err) {
      if (err.response) {
        // Simular error HTTP
        const error = new Error(err.message);
        error.response = {
          data: err.response.data,
          status: err.response.status,
          statusText: err.response.status === 401 ? 'Unauthorized' : 'Error',
          headers: {},
          config,
        };
        error.config = config;
        error.isAxiosError = true;
        throw error;
      }
      throw err;
    }
  };
  console.log('🎭 Mock API adapter activado - modo estático');
}

export default { setupMockAdapter };
