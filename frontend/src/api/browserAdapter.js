/**
 * ============================================
 * BROWSER ADAPTER · Adaptador axios en-navegador
 * ============================================
 * Adaptador personalizado de axios que intercepta TODAS las peticiones
 * y las resuelve localmente usando browserApi.js (SQLite WASM).
 * El frontend funciona como sitio estático 100% autocontenido,
 * sin necesidad de un backend expuesto públicamente.
 */

// Adaptador personalizado de axios que intercepta TODAS las peticiones
// y las resuelve localmente en el navegador usando browserApi.js (SQLite WASM).
// De esta forma el frontend funciona como sitio estático 100% autocontenido
// sin necesidad de un backend expuesto públicamente.
import { handleRequest, ensureReady } from './browserApi.js';

/**
 * Convierte un resultado de handleRequest { status, data } en un objeto
 * de respuesta tipo axios: { data, status, statusText, headers, config }
 * Si el status >= 400, se rechaza la promesa con un error tipo axios:
 * { response: { status, data, ... }, ... }
 */
function toAxiosResponse(result, config) {
  const response = {
    data: result.data,
    status: result.status,
    statusText: result.status >= 200 && result.status < 300 ? 'OK' : 'ERROR',
    headers: { 'content-type': 'application/json' },
    config,
    request: {},
  };
  if (result.status >= 400) {
    const error = new Error(
      (result.data && result.data.message) || `Request failed with status code ${result.status}`
    );
    error.response = response;
    error.config = config;
    error.request = {};
    return Promise.reject(error);
  }
  return Promise.resolve(response);
}

/**
 * Construye un objeto de query params a partir de la URL (search) y de config.params
 */
function buildQuery(url, params) {
  const query = {};
  // Parse querystring de la URL
  try {
    const qIndex = url.indexOf('?');
    if (qIndex !== -1) {
      const qs = url.slice(qIndex + 1);
      const sp = new URLSearchParams(qs);
      for (const [k, v] of sp.entries()) {
        query[k] = v;
      }
    }
  } catch (_) { /* ignore */ }
  // Mezclar con params explícitos de axios
  if (params && typeof params === 'object') {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) {
        query[k] = Array.isArray(v) ? v.join(',') : String(v);
      }
    }
  }
  return query;
}

/**
 * Extrae el pathname (sin querystring ni baseURL) de una URL de axios.
 * axios puede entregar config.url como "/api/estudiantes", "/estudiantes",
 * "http://host/api/estudiantes", etc. Normalizamos a pathname sin /api.
 */
function extractPath(url, baseURL) {
  let u = url || '';
  // Quitar baseURL si está presente
  if (baseURL && u.startsWith(baseURL)) {
    u = u.slice(baseURL.length);
  }
  // Si es URL absoluta, extraer pathname
  if (/^https?:\/\//i.test(u)) {
    try {
      u = new URL(u).pathname;
    } catch (_) { /* leave as is */ }
  }
  // Quitar querystring
  const qIndex = u.indexOf('?');
  if (qIndex !== -1) u = u.slice(0, qIndex);
  // Quitar slash inicial duplicado
  if (!u.startsWith('/')) u = '/' + u;
  return u;
}

/**
 * Adaptador axios. Devuelve una promesa que resuelve/rechaza como axios.
 */
const browserAdapter = async function browserAdapter(config) {
  // Asegurar que la DB del navegador está lista antes de procesar
  try {
    await ensureReady();
  } catch (e) {
    return Promise.reject({
      message: 'No se pudo inicializar la base de datos local: ' + (e && e.message || String(e)),
      config,
      request: {},
    });
  }

  const method = (config.method || 'get').toUpperCase();
  const baseURL = config.baseURL || '';
  const url = config.url || '';
  const path = extractPath(url, baseURL);
  const query = buildQuery(url, config.params);

  // Body: data puede ser objeto, string JSON o FormData
  let body = {};
  if (config.data !== undefined && config.data !== null) {
    if (typeof config.data === 'string') {
      try { body = JSON.parse(config.data); } catch (_) { body = {}; }
    } else if (config.data instanceof FormData) {
      body = {};
      for (const [k, v] of config.data.entries()) body[k] = v;
    } else {
      body = config.data;
    }
  }

  // Headers (para Authorization)
  const headers = {};
  if (config.headers) {
    const h = config.headers;
    // axios normaliza headers: pueden venir como objeto plano o como AxiosHeaders
    const keys = h && typeof h.toJSON === 'function' ? Object.keys(h.toJSON()) : Object.keys(h);
    for (const k of keys) {
      let val;
      try { val = typeof h.get === 'function' ? h.get(k) : h[k]; } catch (_) { val = h[k]; }
      if (val != null) headers[k.toLowerCase()] = String(val);
    }
  }
  // Garantizar Authorization desde el token almacenado (doble seguro)
  if (!headers['authorization']) {
    const token = (typeof localStorage !== 'undefined' && localStorage.getItem('token')) || null;
    if (token) headers['authorization'] = `Bearer ${token}`;
  }

  if (import.meta.env.DEV) {
    console.log(`%c[adapter] ${method} ${path}`, 'color:#9b59b6;font-weight:bold', { query, body });
  }

  const result = await handleRequest(method, path, { body, query, headers });
  return toAxiosResponse(result, config);
};

export { browserAdapter };
export default browserAdapter;
