/**
 * ============================================
 * BROWSER-SIDE DATABASE — SQLite (sql.js / WASM)
 * ============================================
 * Replica exacta del backend/src/config/database.js pero
 * ejecutándose 100% en el navegador mediante sql.js (WASM).
 *
 * Proporciona la misma interfaz mysql2-compatible (query/execute)
 * y el mismo traductor MySQL→SQLite para que los modelos del
 * backend funcionen sin cambios en el cliente.
 */

import initSqlJs from 'sql.js';
import bcrypt from 'bcryptjs';

let SQL = null;
let db = null;
let ready = null;

/* ------------------------------------------------------------------ */
/* SQL TRANSLATOR: MySQL -> SQLite  (idéntico al backend)             */
/* ------------------------------------------------------------------ */

function replaceFunctionCall(str, funcName, replacer) {
    const re = new RegExp('\\b' + funcName + '\\s*\\(', 'gi');
    let result = '';
    let last = 0;
    let m;
    while ((m = re.exec(str)) !== null) {
        const start = m.index;
        const openParen = m.index + m[0].length - 1;
        let depth = 1;
        let i = openParen + 1;
        while (i < str.length && depth > 0) {
            if (str[i] === '(') depth++;
            else if (str[i] === ')') depth--;
            i++;
        }
        const arg = str.slice(openParen + 1, i - 1);
        result += str.slice(last, start) + replacer(arg);
        last = i;
        re.lastIndex = i;
    }
    result += str.slice(last);
    return result;
}

function splitTopLevel(str, delim) {
    const parts = [];
    let depth = 0;
    let cur = '';
    for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        if (ch === delim && depth === 0) {
            parts.push(cur);
            cur = '';
        } else {
            cur += ch;
        }
    }
    if (cur !== '') parts.push(cur);
    return parts;
}

function translateSql(sql) {
    let s = sql;

    s = s.replace(/\bFOR\s+UPDATE\b/gi, '');
    s = s.replace(/\bINSERT\s+IGNORE\b/gi, 'INSERT OR IGNORE');

    let prev;
    do {
        prev = s;
        s = s.replace(/CONCAT\s*\(([^()]*)\)/gi, (m, args) => {
            const parts = args.split(',').map((p) => p.trim());
            return '(' + parts.join(' || ') + ')';
        });
    } while (s !== prev && /CONCAT\s*\(/i.test(s));

    s = s.replace(/DATE_FORMAT\s*\(\s*([^,]+?)\s*,\s*'([^']*)'\s*\)/gi, (m, col, fmt) => {
        const hasAbbrMonth = /%b/.test(fmt);
        const hasFullMonth = /%M/.test(fmt);
        if (!hasAbbrMonth && !hasFullMonth) {
            let f = fmt
                .replace(/%Y/g, '%Y').replace(/%y/g, '%y')
                .replace(/%m/g, '%m').replace(/%d/g, '%d')
                .replace(/%H/g, '%H').replace(/%i/g, '%M')
                .replace(/%s/g, '%S');
            return `strftime('${f}', ${col})`;
        }
        const abbrCase = `(CASE CAST(strftime('%m',${col}) AS INTEGER) ` +
            `WHEN 1 THEN 'Jan' WHEN 2 THEN 'Feb' WHEN 3 THEN 'Mar' ` +
            `WHEN 4 THEN 'Apr' WHEN 5 THEN 'May' WHEN 6 THEN 'Jun' ` +
            `WHEN 7 THEN 'Jul' WHEN 8 THEN 'Aug' WHEN 9 THEN 'Sep' ` +
            `WHEN 10 THEN 'Oct' WHEN 11 THEN 'Nov' WHEN 12 THEN 'Dec' END)`;
        const fullCase = `(CASE CAST(strftime('%m',${col}) AS INTEGER) ` +
            `WHEN 1 THEN 'January' WHEN 2 THEN 'February' WHEN 3 THEN 'March' ` +
            `WHEN 4 THEN 'April' WHEN 5 THEN 'May' WHEN 6 THEN 'June' ` +
            `WHEN 7 THEN 'July' WHEN 8 THEN 'August' WHEN 9 THEN 'September' ` +
            `WHEN 10 THEN 'October' WHEN 11 THEN 'November' WHEN 12 THEN 'December' END)`;
        const parts = [];
        let buf = '';
        const flush = () => { if (buf) { parts.push(`'${buf.replace(/'/g, "''")}'`); buf = ''; } };
        for (let i = 0; i < fmt.length; i++) {
            const c = fmt[i];
            if (c === '%' && i + 1 < fmt.length) {
                const spec = fmt[i + 1];
                if (spec === 'b') { flush(); parts.push(abbrCase); i++; continue; }
                if (spec === 'M') { flush(); parts.push(fullCase); i++; continue; }
                if (spec === 'Y') { flush(); parts.push(`strftime('%Y',${col})`); i++; continue; }
                if (spec === 'y') { flush(); parts.push(`strftime('%y',${col})`); i++; continue; }
                if (spec === 'm') { flush(); parts.push(`strftime('%m',${col})`); i++; continue; }
                if (spec === 'd') { flush(); parts.push(`strftime('%d',${col})`); i++; continue; }
                if (spec === 'H') { flush(); parts.push(`strftime('%H',${col})`); i++; continue; }
                if (spec === 'i') { flush(); parts.push(`strftime('%M',${col})`); i++; continue; }
                if (spec === 's') { flush(); parts.push(`strftime('%S',${col})`); i++; continue; }
                buf += c;
            } else { buf += c; }
        }
        flush();
        return '(' + parts.join(' || ') + ')';
    });

    s = s.replace(/\bCURDATE\s*\(\s*\)/gi, "date('now','localtime')");
    s = s.replace(/\bNOW\s*\(\s*\)/gi, "datetime('now','localtime')");
    s = replaceFunctionCall(s, 'YEAR', (arg) => `CAST(strftime('%Y',${arg}) AS INTEGER)`);
    s = replaceFunctionCall(s, 'MONTH', (arg) => `CAST(strftime('%m',${arg}) AS INTEGER)`);
    s = replaceFunctionCall(s, 'DATEDIFF', (arg) => {
        const parts = splitTopLevel(arg, ',');
        if (parts.length === 2) {
            return `(CAST(julianday(${parts[0].trim()}) - julianday(${parts[1].trim()}) AS INTEGER))`;
        }
        return `(julianday(${arg}))`;
    });
    s = replaceFunctionCall(s, 'DATE_SUB', (arg) => {
        const m = arg.match(/^([^,]+(?:\([^)]*\)[^,]*)*),\s*INTERVAL\s+(\d+|\?)\s+(MONTH|DAY)\s*$/i);
        if (m) {
            const d = m[1].trim();
            const n = m[2];
            const unit = m[3].toUpperCase();
            const unitWord = unit === 'MONTH' ? 'months' : 'days';
            if (n === '?') return `date(${d}, '-' || ? || ' ${unitWord}')`;
            return `date(${d}, '-${n} ${unitWord}')`;
        }
        return `DATE_SUB(${arg})`;
    });

    s = s.replace(/\bSUBSTRING\s*\(/gi, 'substr(');
    s = s.replace(/\bLENGTH\s*\(/gi, 'length(');
    s = s.replace(/CAST\s*\(([^)]*?)\s+AS\s+UNSIGNED\s*\)/gi, 'CAST($1 AS INTEGER)');
    // Convert MySQL double-quoted string literals to single-quoted (SQLite uses ' for strings)
    // Only convert double-quoted strings that appear to be string literals (not identifiers)
    // Pattern: "text" where text doesn't contain spaces that would suggest a column alias
    s = s.replace(/"([^"]*)"/g, (match, inner) => {
        // Skip if it looks like a column reference (contains dots, or is all uppercase with underscores)
        // But in MySQL mode, double quotes are string literals, so convert them
        return "'" + inner.replace(/'/g, "''") + "'";
    });
    s = s.replace(/ON\s+UPDATE\s+CURRENT_TIMESTAMP/gi, '');
    s = s.replace(/ENUM\s*\([^)]*\)/gi, 'TEXT');
    s = s.replace(/\bAUTO_INCREMENT\b/gi, 'AUTOINCREMENT');
    s = s.replace(/\bBOOLEAN\b/gi, 'INTEGER');
    s = s.replace(/\bDATETIME\b(?!\s*\()/gi, 'TEXT');
    s = s.replace(/\bTIMESTAMP\b(?!\s*\()/gi, 'TEXT');
    s = s.replace(/\bDATE\b(?!\s*_|\s*FORMAT|\s*\(|s)/gi, 'TEXT');
    s = s.replace(/\bDECIMAL\s*\(\s*\d+\s*,\s*\d+\s*\)/gi, 'REAL');
    s = s.replace(/\bDECIMAL\b/gi, 'REAL');
    s = s.replace(/\bINT\b(?!\s*EGER)/gi, 'INTEGER');
    s = s.replace(/\bVARCHAR\s*\(\s*\d+\s*\)/gi, 'TEXT');
    s = s.replace(/\bVARCHAR\b/gi, 'TEXT');
    s = s.replace(/UNIQUE\s+KEY\s+\w+\s*\(([^)]+)\)/gi, 'UNIQUE ($1)');
    s = s.replace(/\bKEY\s+\w+\s*\(([^)]+)\)/gi, '');
    s = s.replace(/^(DROP|CREATE)\s+DATABASE.*$/gmi, '');
    s = s.replace(/^USE\s+\w+.*$/gmi, '');

    return s;
}

/* ------------------------------------------------------------------ */
/* RESULT ADAPTERS                                                     */
/* ------------------------------------------------------------------ */

function rowsFromResult(stmt) {
    const cols = stmt.getColumnNames();
    const out = [];
    while (stmt.step()) {
        const vals = stmt.get();
        const row = {};
        for (let i = 0; i < cols.length; i++) row[cols[i]] = vals[i];
        out.push(row);
    }
    stmt.free();
    return out;
}

function normalizeRows(rows) {
    return rows.map((row) => {
        const r = {};
        for (const [k, v] of Object.entries(row)) r[k] = v;
        return r;
    });
}

/* ------------------------------------------------------------------ */
/* CORE QUERY EXECUTION (mysql2-compatible)                            */
/* ------------------------------------------------------------------ */

async function runQuery(sql, params = []) {
    if (!db) throw new Error('Database not initialized');
    const translated = translateSql(sql);
    const safeParams = (params || []).map((p) => {
        if (typeof p === 'boolean') return p ? 1 : 0;
        if (p instanceof Date) return p.toISOString();
        return p;
    });

    try {
        const stmt = db.prepare(translated);
        stmt.bind(safeParams);
        const rows = rowsFromResult(stmt);
        const trimmed = translated.trim().toUpperCase();
        let insertId = null, affectedRows = 0, changedRows = 0;

        if (trimmed.startsWith('INSERT')) {
            try {
                const r = db.exec('SELECT last_insert_rowid() AS id');
                insertId = r[0] ? r[0].values[0][0] : null;
            } catch (_) {}
            affectedRows = db.getRowsModified();
            changedRows = affectedRows;
        } else if (trimmed.startsWith('UPDATE') || trimmed.startsWith('DELETE')) {
            affectedRows = db.getRowsModified();
            changedRows = affectedRows;
        }

        const result = { insertId, affectedRows, changedRows, fieldCount: 0 };
        if (trimmed.startsWith('SELECT') || trimmed.startsWith('PRAGMA') || trimmed.startsWith('WITH')) {
            return [normalizeRows(rows), []];
        }
        return [result, []];
    } catch (err) {
        const errMsg = (err && err.message) ? err.message : String(err);
        const e = new Error(`DB error: ${errMsg} | SQL: ${translated}`);
        e.original = err;
        throw e;
    }
}

/* ------------------------------------------------------------------ */
/* POOL INTERFACE (mimics mysql2/promise)                              */
/* ------------------------------------------------------------------ */

class Connection {
    async beginTransaction() { db.run('BEGIN'); return true; }
    async commit() { db.run('COMMIT'); return true; }
    async rollback() { try { db.run('ROLLBACK'); } catch (_) {} return true; }
    async query(sql, params) { return runQuery(sql, params); }
    async execute(sql, params) { return runQuery(sql, params); }
    release() {}
}

const mockPool = {
    async query(sql, params) { return runQuery(sql, params); },
    async execute(sql, params) { return runQuery(sql, params); },
    async getConnection() { return new Connection(); },
    promise() { return mockPool; },
    escape(value) {
        if (value === null || value === undefined) return 'NULL';
        if (typeof value === 'number') return String(value);
        if (typeof value === 'boolean') return value ? '1' : '0';
        return "'" + String(value).replace(/'/g, "''") + "'";
    },
};

export const promisePool = mockPool;

/* ------------------------------------------------------------------ */
/* SCHEMA + SEED  (idéntico al backend)                                */
/* ------------------------------------------------------------------ */

function execMulti(sqlText) { db.exec(sqlText); }

function seedDatabase() {
    const hash = (pw) => bcrypt.hashSync(pw, 10);
    const pwAdmin = hash('Admin123!');
    const pwDirector = hash('Director123!');
    const pwDocente = hash('Docente123!');
    const pwEstudiante = hash('Estudiante123!');
    const pwPadre = hash('Padre123!');
    const now = new Date().toISOString();

    // ---------- SUCURSALES ----------
    const sucursales = [
        [1, 'New Direction Academy', 'Kissimmee', '1234 W Oak St, Kissimmee, FL 34741', '407-555-0101', 'kissimmee@newdirection.edu', '07:00', '15:00', 1],
        [2, 'New Direction Academy', 'Orlando', '5678 E Pine St, Orlando, FL 32801', '407-555-0102', 'orlando@newdirection.edu', '08:00', '16:00', 1],
    ];
    sucursales.forEach((s) => db.run(
        `INSERT INTO sucursales (id, nombre, zona, direccion, telefono, email, horario_apertura, horario_cierre, activo) VALUES (?,?,?,?,?,?,?,?,?)`,
        s
    ));

    const usuarios = [
        [1, 'superadmin', 'superadmin@academix.com', pwAdmin, 'Super', 'Admin', 'SUPER_ADMIN', now, 1, now],
        [2, 'admin', 'admin@academix.com', pwAdmin, 'Administrador', 'Sistema', 'ADMIN', now, 1, now],
        [3, 'director', 'director@academix.com', pwDirector, 'Carlos', 'Mendoza', 'DIRECTOR', now, 1, now],
        [4, 'coordinador', 'coordinador@academix.com', pwAdmin, 'Laura', 'Fernandez', 'COORDINADOR', now, 1, now],
        [5, 'secretaria', 'secretaria@academix.com', pwAdmin, 'Marta', 'Suarez', 'SECRETARIA', now, 1, now],
        [6, 'docente', 'docente@academix.com', pwDocente, 'Jorge Luis', 'Gomez', 'DOCENTE', now, 1, now],
        [7, 'docente2', 'docente2@academix.com', pwDocente, 'Ana Maria', 'Martinez', 'DOCENTE', now, 1, now],
        [8, 'estudiante', 'estudiante@academix.com', pwEstudiante, 'Carlos Andres', 'Perez Gomez', 'ESTUDIANTE', now, 1, now],
        [9, 'padre', 'jorge.perez@email.com', pwPadre, 'Jorge Luis', 'Perez Soto', 'PADRE', now, 1, now],
    ];
    usuarios.forEach((u) => {
        db.run(`INSERT INTO usuarios (id, username, email, password, nombres, apellidos, rol, ultimo_login, activo, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`, u);
    });

    const grados = [
        [1, '1P', '1° Primaria', 'Primaria', 1, 1], [2, '2P', '2° Primaria', 'Primaria', 2, 1],
        [3, '3P', '3° Primaria', 'Primaria', 3, 1], [4, '4P', '4° Primaria', 'Primaria', 4, 1],
        [5, '5P', '5° Primaria', 'Primaria', 5, 1], [6, '6P', '6° Primaria', 'Primaria', 6, 1],
        [7, '1S', '1° Secundaria', 'Secundaria', 7, 1], [8, '2S', '2° Secundaria', 'Secundaria', 8, 1],
        [9, '3S', '3° Secundaria', 'Secundaria', 9, 1], [10, '4S', '4° Secundaria', 'Secundaria', 10, 1],
        [11, '5S', '5° Secundaria', 'Secundaria', 11, 1],
    ];
    grados.forEach((g) => db.run(`INSERT INTO grados (id, codigo, nombre, nivel, orden, activo) VALUES (?,?,?,?,?,?)`, g));

    const secciones = [
        [1, '7-A', '1° Secundaria A', 'A', 7, 30, 1], [2, '7-B', '1° Secundaria B', 'B', 7, 30, 1],
        [3, '8-A', '2° Secundaria A', 'A', 8, 30, 1], [4, '8-B', '2° Secundaria B', 'B', 8, 30, 1],
        [5, '9-A', '3° Secundaria A', 'A', 9, 30, 1], [6, '9-B', '3° Secundaria B', 'B', 9, 30, 1],
        [7, '10-A', '4° Secundaria A', 'A', 10, 30, 1], [8, '11-A', '5° Secundaria A', 'A', 11, 30, 1],
    ];
    secciones.forEach((s) => db.run(`INSERT INTO secciones (id, codigo, nombre, letra, grado_id, capacidad_maxima, activo) VALUES (?,?,?,?,?,?,?)`, s));

    const docentes = [
        [1, 'DOC001', 'Jorge Luis', 'Gomez', '1985-04-12', 'DNI', '40123456', 'Av. Lima 123', '987654321', 'docente@academix.com', null, 'Matemáticas', '2018-03-01', 'ACTIVO', 1, 1],
        [2, 'DOC002', 'Ana Maria', 'Martinez', '1990-07-22', 'DNI', '40123457', 'Av. Lima 456', '987654322', 'docente2@academix.com', null, 'Historia', '2019-03-01', 'ACTIVO', 1, 1],
        [3, 'DOC003', 'Carlos', 'Vargas', '1982-11-03', 'DNI', '40123458', 'Av. Lima 789', '987654323', 'carlos.vargas@academix.edu', null, 'Ciencias', '2020-03-01', 'ACTIVO', 1, 1],
        [4, 'DOC004', 'Sofia', 'Reyes', '1988-09-15', 'DNI', '40123459', 'Av. Lima 101', '987654324', 'sofia.reyes@academix.edu', null, 'Lenguaje', '2021-03-01', 'ACTIVO', 1, 2],
        [5, 'DOC005', 'Miguel', 'Torres', '1979-06-30', 'DNI', '40123460', 'Av. Lima 202', '987654325', 'miguel.torres@academix.edu', null, 'Educación Física', '2015-03-01', 'ACTIVO', 1, 2],
        [6, 'DOC006', 'Patricia', 'Diaz', '1991-02-18', 'DNI', '40123461', 'Av. Lima 303', '987654326', 'patricia.diaz@academix.edu', null, 'Inglés', '2022-03-01', 'ACTIVO', 1, 2],
        [7, 'DOC007', 'Roberto', 'Castillo', '1984-12-05', 'DNI', '40123462', 'Av. Lima 404', '987654327', 'roberto.castillo@academix.edu', null, 'Geografía', '2017-03-01', 'INACTIVO', 0, 1],
    ];
    docentes.forEach((d) => db.run(`INSERT INTO docentes (id, codigo, nombres, apellidos, fecha_nacimiento, tipo_documento, numero_documento, direccion, telefono, email, foto_url, especialidad, fecha_ingreso, estado, activo, sucursal_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, d));

    const estBase = [
        [1, 'EST-2024-0001', 'Carlos Andrés', 'Perez Gomez', '2011-05-14', 'M', 'DNI', '70123456', 'Av. Sol 123', '987111111', 'estudiante@academix.com', '2024-03-01', 'ACTIVO', 9, 5, 1, 1],
        [2, 'EST-2024-0002', 'Maria Fernanda', 'Lopez Silva', '2011-08-22', 'F', 'DNI', '70123457', 'Av. Sol 456', '987111112', 'maria.lopez@student.com', '2024-03-01', 'ACTIVO', 9, 5, 1, 1],
        [3, 'EST-2024-0003', 'Juan Diego', 'Garcia Torres', '2010-02-10', 'M', 'DNI', '70123458', 'Av. Sol 789', '987111113', 'juan.garcia@student.com', '2023-03-01', 'ACTIVO', 10, 7, 1, 1],
        [4, 'EST-2024-0004', 'Lucia', 'Ramirez Paz', '2013-11-05', 'F', 'DNI', '70123459', 'Av. Sol 101', '987111114', 'lucia.ramirez@student.com', '2025-03-01', 'INACTIVO', 7, 1, 0, 1],
        [5, 'EST-2024-0005', 'Pedro', 'Castillo Ruiz', '2009-07-30', 'M', 'DNI', '70123460', 'Av. Sol 202', '987111115', 'pedro.castillo@student.com', '2022-03-01', 'ACTIVO', 11, 8, 1, 1],
        [6, 'EST-2024-0006', 'Ana Sofia', 'Vargas Diaz', '2012-04-18', 'F', 'DNI', '70123461', 'Av. Sol 303', '987111116', 'ana.vargas@student.com', '2024-03-01', 'ACTIVO', 8, 3, 1, 2],
        [7, 'EST-2024-0007', 'Luis', 'Mendoza Castro', '2011-09-12', 'M', 'DNI', '70123462', 'Av. Sol 404', '987111117', 'luis.mendoza@student.com', '2024-03-01', 'RETIRADO', 9, 6, 0, 2],
        [8, 'EST-2024-0008', 'Camila', 'Rojas Peña', '2010-12-25', 'F', 'DNI', '70123463', 'Av. Sol 505', '987111118', 'camila.rojas@student.com', '2023-03-01', 'ACTIVO', 10, 7, 1, 2],
        [9, 'EST-2024-0009', 'Diego', 'Flores Quispe', '2011-01-19', 'M', 'DNI', '70123464', 'Av. Sol 606', '987111119', 'diego.flores@student.com', '2024-03-01', 'ACTIVO', 9, 5, 1, 2],
        [10, 'EST-2024-0010', 'Valeria', 'Cruz Salazar', '2012-03-08', 'F', 'DNI', '70123465', 'Av. Sol 707', '987111120', 'valeria.cruz@student.com', '2024-03-01', 'ACTIVO', 8, 3, 1, 2],
        [11, 'EST-2024-0011', 'Mateo', 'Aguilar Rios', '2011-06-27', 'M', 'DNI', '70123466', 'Av. Sol 808', '987111121', 'mateo.aguilar@student.com', '2024-03-01', 'ACTIVO', 9, 5, 1, 1],
        [12, 'EST-2024-0012', 'Sofia', 'Mendoza Lara', '2010-10-14', 'F', 'DNI', '70123467', 'Av. Sol 909', '987111122', 'sofia.mendoza@student.com', '2023-03-01', 'ACTIVO', 10, 7, 1, 2],
    ];
    estBase.forEach((e) => db.run(`INSERT INTO estudiantes (id, codigo, nombres, apellidos, fecha_nacimiento, genero, tipo_documento, numero_documento, direccion, telefono, email, fecha_ingreso, estado, grado_id, seccion_id, activo, sucursal_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, e));

    // Actualizar estudiantes con info personal ampliada, familiar y encargado
    const estFamilia = [
        [1, 'Lima', 'Peruana', 'Español', 'Jorge Luis', 'Perez Soto', '987100001', 'jorge.perez@email.com', 'Ingeniero Civil', 'Maria Elena', 'Gomez Rios', '987100002', 'maria.gomez@email.com', 'Enfermera', 'Jorge Luis', 'Perez Soto', 'Padre', '987100001', 'jorge.perez@email.com', 'Av. Sol 123', 'Ingeniero Civil', 'DNI', '45123456'],
        [2, 'Arequipa', 'Peruana', 'Español', 'Carlos Alberto', 'Lopez Mendez', '987100003', 'carlos.lopez@email.com', 'Comerciante', 'Sofia Carmen', 'Silva Torres', '987100004', 'sofia.silva@email.com', 'Docente', 'Sofia Carmen', 'Silva Torres', 'Madre', '987100004', 'sofia.silva@email.com', 'Av. Sol 456', 'Docente', 'DNI', '45123457'],
        [3, 'Cusco', 'Peruana', 'Español', 'Roberto', 'Garcia Vega', '987100005', 'roberto.garcia@email.com', 'Agricultor', 'Patricia', 'Torres Luna', '987100006', 'patricia.torres@email.com', 'Ama de casa', 'Roberto', 'Garcia Vega', 'Padre', '987100005', 'roberto.garcia@email.com', 'Av. Sol 789', 'Agricultor', 'DNI', '45123458'],
        [4, 'Lima', 'Peruana', 'Español', 'Fernando', 'Ramirez Diaz', '987100007', 'fernando.ramirez@email.com', 'Contador', 'Lucia', 'Paz Mendoza', '987100008', 'lucia.paz@email.com', 'Arquitecta', 'Lucia', 'Paz Mendoza', 'Madre', '987100008', 'lucia.paz@email.com', 'Av. Sol 101', 'Arquitecta', 'DNI', '45123459'],
        [5, 'Piura', 'Peruana', 'Español', 'Manuel', 'Castillo Vega', '987100009', 'manuel.castillo@email.com', 'Mecánico', 'Rosa', 'Ruiz Flores', '987100010', 'rosa.ruiz@email.com', 'Estilista', 'Manuel', 'Castillo Vega', 'Padre', '987100009', 'manuel.castillo@email.com', 'Av. Sol 202', 'Mecánico', 'DNI', '45123460'],
        [6, 'Lima', 'Peruana', 'Español', 'Diego', 'Vargas Salazar', '987100011', 'diego.vargas@email.com', 'Policía', 'Carmen', 'Diaz Paredes', '987100012', 'carmen.diaz@email.com', 'Recepcionista', 'Carmen', 'Diaz Paredes', 'Madre', '987100012', 'carmen.diaz@email.com', 'Av. Sol 303', 'Recepcionista', 'DNI', '45123461'],
        [7, 'Trujillo', 'Peruana', 'Español', 'Hugo', 'Mendoza Rios', '987100013', 'hugo.mendoza@email.com', 'Electricista', 'Ana', 'Castro Vera', '987100014', 'ana.castro@email.com', 'Cocinera', 'Hugo', 'Mendoza Rios', 'Padre', '987100013', 'hugo.mendoza@email.com', 'Av. Sol 404', 'Electricista', 'DNI', '45123462'],
        [8, 'Lima', 'Peruana', 'Español', 'Raul', 'Rojas Cortez', '987100015', 'raul.rojas@email.com', 'Administrador', 'Teresa', 'Peña Solis', '987100016', 'teresa.pena@email.com', 'Contadora', 'Teresa', 'Peña Solis', 'Madre', '987100016', 'teresa.pena@email.com', 'Av. Sol 505', 'Contadora', 'DNI', '45123463'],
        [9, 'Chiclayo', 'Peruana', 'Español', 'Jose', 'Flores Quispe', '987100017', 'jose.flores@email.com', 'Carpintero', 'Elena', 'Quispe Marquez', '987100018', 'elena.quispe@email.com', 'Modista', 'Jose', 'Flores Quispe', 'Padre', '987100017', 'jose.flores@email.com', 'Av. Sol 606', 'Carpintero', 'DNI', '45123464'],
        [10, 'Lima', 'Peruana', 'Español', 'Miguel', 'Cruz Herrera', '987100019', 'miguel.cruz@email.com', 'Chofer', 'Patricia', 'Salazar Ortiz', '987100020', 'patricia.salazar@email.com', 'Enfermera', 'Patricia', 'Salazar Ortiz', 'Madre', '987100020', 'patricia.salazar@email.com', 'Av. Sol 707', 'Enfermera', 'DNI', '45123465'],
        [11, 'Ica', 'Peruana', 'Español', 'Walter', 'Aguilar Diaz', '987100021', 'walter.aguilar@email.com', 'Agricultor', 'Juana', 'Rios Cisneros', '987100022', 'juana.rios@email.com', 'Comerciante', 'Walter', 'Aguilar Diaz', 'Padre', '987100021', 'walter.aguilar@email.com', 'Av. Sol 808', 'Agricultor', 'DNI', '45123466'],
        [12, 'Lima', 'Peruana', 'Español', 'Carlos', 'Mendoza Paredes', '987100023', 'carlos.mendoza@email.com', 'Ingeniero', 'Rosa', 'Lara Vega', '987100024', 'rosa.lara@email.com', 'Docente', 'Rosa', 'Lara Vega', 'Madre', '987100024', 'rosa.lara@email.com', 'Av. Sol 909', 'Docente', 'DNI', '45123467'],
    ];
    estFamilia.forEach((f) => db.run(
        `UPDATE estudiantes SET lugar_nacimiento=?, nacionalidad=?, idioma_domicilio=?, padre_nombre=?, padre_apellidos=?, padre_telefono=?, padre_email=?, padre_ocupacion=?, madre_nombre=?, madre_apellidos=?, madre_telefono=?, madre_email=?, madre_ocupacion=?, encargado_nombre=?, encargado_apellidos=?, encargado_parentesco=?, encargado_telefono=?, encargado_email=?, encargado_direccion=?, encargado_ocupacion=?, encargado_documento_tipo=?, encargado_documento_numero=? WHERE id=?`,
        [...f.slice(1), f[0]]
    ));

    // Horarios de ejemplo (estudiante 1 y 2 — grado 9, seccion 5)
    const horariosBase = [
        [1, 1, 1, 'LUNES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [2, 1, 2, 'LUNES', '09:00', '10:00', 'A-101', 'Ana Martinez', ''],
        [3, 1, 3, 'LUNES', '10:00', '11:00', 'A-102', 'Carlos Vargas', ''],
        [4, 1, 1, 'MARTES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [5, 1, 6, 'MARTES', '09:00', '10:00', 'A-103', 'Miguel Torres', ''],
        [6, 1, 1, 'MIERCOLES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [7, 1, 3, 'MIERCOLES', '10:00', '11:00', 'A-102', 'Carlos Vargas', ''],
        [8, 1, 1, 'JUEVES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [9, 1, 6, 'JUEVES', '09:00', '10:00', 'A-103', 'Miguel Torres', ''],
        [10, 1, 1, 'VIERNES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [11, 1, 2, 'VIERNES', '10:00', '11:00', 'A-102', 'Ana Martinez', ''],
        [12, 2, 1, 'LUNES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
        [13, 2, 6, 'MARTES', '09:00', '10:00', 'A-103', 'Miguel Torres', ''],
        [14, 2, 3, 'MIERCOLES', '10:00', '11:00', 'A-102', 'Carlos Vargas', ''],
        [15, 2, 1, 'VIERNES', '08:00', '09:00', 'A-101', 'Carlos Mendez', ''],
    ];
    horariosBase.forEach((h) => db.run(
        `INSERT INTO horarios (id, estudiante_id, curso_id, dia_semana, hora_inicio, hora_fin, aula, docente_nombre, observaciones, activo) VALUES (?,?,?,?,?,?,?,?,?,1)`,
        h
    ));

    // ---------- HORARIOS GENERALES (Mon-Fri, per sucursal + grado) ----------
    const horariosGenerales = [
        [1, 1, 9, null, 1, 1, 'LUNES', '08:00', '09:00', 'A-101', 'Álgebra', ''],
        [2, 1, 9, null, 2, 2, 'LUNES', '09:00', '10:00', 'A-101', 'Historia Universal', ''],
        [3, 1, 9, null, 3, 3, 'LUNES', '10:00', '11:00', 'A-102', 'Biología', ''],
        [4, 1, 9, null, 7, 6, 'LUNES', '11:00', '12:00', 'A-104', 'Inglés', ''],
        [5, 1, 9, null, 1, 1, 'MARTES', '08:00', '09:00', 'A-101', 'Álgebra', ''],
        [6, 1, 9, null, 6, 5, 'MARTES', '09:00', '10:00', 'A-103', 'Educación Física', ''],
        [7, 1, 9, null, 4, 4, 'MARTES', '10:00', '11:00', 'A-105', 'Literatura', ''],
        [8, 1, 9, null, 1, 1, 'MIERCOLES', '08:00', '09:00', 'A-101', 'Álgebra', ''],
        [9, 1, 9, null, 3, 3, 'MIERCOLES', '10:00', '11:00', 'A-102', 'Biología', ''],
        [10, 1, 9, null, 8, 7, 'MIERCOLES', '11:00', '12:00', 'A-106', 'Geografía', ''],
        [11, 1, 9, null, 1, 1, 'JUEVES', '08:00', '09:00', 'A-101', 'Álgebra', ''],
        [12, 1, 9, null, 6, 5, 'JUEVES', '09:00', '10:00', 'A-103', 'Educación Física', ''],
        [13, 1, 9, null, 2, 2, 'JUEVES', '10:00', '11:00', 'A-101', 'Historia Universal', ''],
        [14, 1, 9, null, 1, 1, 'VIERNES', '08:00', '09:00', 'A-101', 'Álgebra', ''],
        [15, 1, 9, null, 4, 4, 'VIERNES', '10:00', '11:00', 'A-102', 'Literatura', ''],
        [16, 2, 9, null, 1, 1, 'LUNES', '09:00', '10:00', 'B-101', 'Álgebra', ''],
        [17, 2, 9, null, 2, 2, 'LUNES', '10:00', '11:00', 'B-101', 'Historia Universal', ''],
        [18, 2, 9, null, 3, 3, 'LUNES', '11:00', '12:00', 'B-102', 'Biología', ''],
        [19, 2, 9, null, 7, 6, 'MARTES', '09:00', '10:00', 'B-104', 'Inglés', ''],
        [20, 2, 9, null, 4, 4, 'MARTES', '10:00', '11:00', 'B-105', 'Literatura', ''],
        [21, 2, 9, null, 6, 5, 'MIERCOLES', '09:00', '10:00', 'B-103', 'Educación Física', ''],
        [22, 2, 9, null, 1, 1, 'JUEVES', '09:00', '10:00', 'B-101', 'Álgebra', ''],
        [23, 2, 9, null, 8, 7, 'JUEVES', '10:00', '11:00', 'B-106', 'Geografía', ''],
        [24, 2, 9, null, 3, 3, 'VIERNES', '09:00', '10:00', 'B-102', 'Biología', ''],
        [25, 2, 9, null, 7, 6, 'VIERNES', '10:00', '11:00', 'B-104', 'Inglés', ''],
    ];
    horariosGenerales.forEach((hg) => db.run(
        `INSERT INTO horarios_generales (id, sucursal_id, grado_id, seccion_id, curso_id, docente_id, dia_semana, hora_inicio, hora_fin, aula, materia, observaciones, activo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`,
        hg
    ));

    const cursos = [
        [1, 'CUR001', 'Álgebra', 'Fundamentos de álgebra', 4, 9, 1, 1],
        [2, 'CUR002', 'Historia Universal', 'Historia del mundo', 3, 9, 2, 1],
        [3, 'CUR003', 'Biología', 'Estudio de los seres vivos', 4, 10, 3, 1],
        [4, 'CUR004', 'Literatura', 'Análisis literario', 5, 11, 4, 1],
        [5, 'CUR005', 'Geometría', 'Figuras y cuerpos geométricos', 4, 7, 1, 1],
        [6, 'CUR006', 'Educación Física', 'Desarrollo físico', 2, 8, 5, 1],
        [7, 'CUR007', 'Inglés', 'Idioma inglés básico', 3, 9, 6, 1],
        [8, 'CUR008', 'Geografía', 'Geografía del Perú', 3, 10, 7, 1],
    ];
    cursos.forEach((c) => db.run(`INSERT INTO cursos (id, codigo, nombre, descripcion, horas_semanales, grado_id, docente_id, activo) VALUES (?,?,?,?,?,?,?,?)`, c));

    const evaluaciones = [
        [1, 'EV001', 'Examen Parcial 1', 'Examen del primer bimestre', 1, 'EXAMEN', 30, 20, '2024-04-15', '2024-04-20', 'PUBLICADA', 1],
        [2, 'EV002', 'Práctica 1', 'Práctica calificada de álgebra', 1, 'PRACTICA', 10, 20, '2024-04-10', null, 'CALIFICADA', 1],
        [3, 'EV003', 'Examen de Historia', 'Evaluación de historia universal', 2, 'EXAMEN', 30, 20, '2024-05-01', '2024-05-05', 'PUBLICADA', 1],
        [4, 'EV004', 'Proyecto Final Biología', 'Proyecto integrador', 3, 'PROYECTO', 40, 20, '2024-06-15', '2024-06-30', 'PROGRAMADA', 1],
        [5, 'EV005', 'Ensayo Literatura', 'Análisis de obra', 4, 'EXAMEN', 25, 20, '2024-05-20', '2024-05-25', 'BORRADOR', 1],
    ];
    evaluaciones.forEach((e) => db.run(`INSERT INTO evaluaciones (id, codigo, nombre, descripcion, curso_id, tipo, ponderacion, puntaje_maximo, fecha_publicacion, fecha_cierre, estado, activo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, e));

    const notasData = [
        [1, 1, 16, 'B', 'REGISTRADA'], [2, 1, 18, 'A', 'REGISTRADA'],
        [9, 1, 14, 'C', 'REGISTRADA'], [11, 1, 11, 'D', 'REGISTRADA'],
        [1, 2, 17, 'A', 'REGISTRADA'], [2, 2, 19, 'A', 'REGISTRADA'],
        [9, 2, 15, 'B', 'REGISTRADA'], [1, 3, 13, 'C', 'REGISTRADA'],
        [2, 3, 16, 'B', 'REGISTRADA'], [3, 3, 12, 'C', 'REGISTRADA'],
        [3, 4, 15, 'B', 'REGISTRADA'], [8, 4, 17, 'A', 'REGISTRADA'],
        [12, 4, 14, 'C', 'REGISTRADA'],
    ];
    let notaId = 1;
    notasData.forEach((n) => db.run(`INSERT INTO notas (id, estudiante_id, evaluacion_id, nota, nota_letra, estado, publicado) VALUES (?,?,?,?,?,?,1)`, [notaId++, n[0], n[1], n[2], n[3], n[4]]));

    const today = new Date();
    const fmt = (d) => d.toISOString().split('T')[0];
    const dayAgo = new Date(today.getTime() - 86400000);
    const twoDaysAgo = new Date(today.getTime() - 86400000 * 2);
    const asistencias = [
        [1, 1, fmt(today), 'P', null, null], [2, 1, fmt(today), 'FI', null, null],
        [9, 1, fmt(today), 'T', 'Llegó tarde', null], [11, 1, fmt(today), 'FJ', null, 'Cita médica'],
        [1, 2, fmt(dayAgo), 'P', null, null], [2, 2, fmt(dayAgo), 'P', null, null],
        [3, 3, fmt(dayAgo), 'T', 'Problemas de transporte', null],
        [5, 4, fmt(twoDaysAgo), 'P', null, null], [6, 6, fmt(twoDaysAgo), 'FI', null, null],
        [8, 3, fmt(twoDaysAgo), 'P', null, null], [12, 4, fmt(twoDaysAgo), 'FJ', null, 'Viaje familiar'],
        [10, 7, fmt(today), 'P', null, null], [4, 5, fmt(dayAgo), 'P', null, null],
    ];
    let asisId = 1;
    asistencias.forEach((a) => db.run(`INSERT INTO asistencias (id, estudiante_id, curso_id, fecha, tipo, observaciones, justificacion, registrado_por, fecha_hora) VALUES (?,?,?,?,?,?,?,?,?)`, [asisId++, a[0], a[1], a[2], a[3], a[4], a[5], 6, a[2] + ' ' + (a[2] === fmt(today) ? '08:30:00' : '09:00:00')]));

    // PENSIONES + CUOTAS + PAGOS
    const activeEstudiantes = [1, 2, 3, 5, 6, 8, 9, 10, 11, 12];
    const montoTotal = 1000, nCuotas = 10, montoCuota = montoTotal / nCuotas;
    let pensionId = 1, cuotaId = 1, pagoId = 1;
    const currentYear = new Date().getFullYear();

    activeEstudiantes.forEach((estId, idx) => {
        const estadoPension = idx % 4 === 0 ? 'PAGADA' : idx % 3 === 0 ? 'VENCIDA' : 'PENDIENTE';
        const venc = new Date(currentYear, 2, 10).toISOString().split('T')[0];
        db.run(`INSERT INTO pensiones (id, estudiante_id, mes, monto, fecha_vencimiento, estado, observaciones) VALUES (?,?,?,?,?,?,?)`, [pensionId, estId, `${currentYear}-03-01`, montoTotal, venc, estadoPension, 'Pensión ' + currentYear]);
        for (let i = 0; i < nCuotas; i++) {
            const fv = new Date(currentYear, 2 + i, 10);
            const fvStr = fv.toISOString().split('T')[0];
            const isLast = i === nCuotas - 1;
            const monto = isLast ? montoTotal - montoCuota * (nCuotas - 1) : montoCuota;
            const pagada = estadoPension === 'PAGADA' ? true : i < (idx % 3);
            const montoPagado = pagada ? monto : 0;
            const saldo = pagada ? 0 : monto;
            const cuotaEstado = pagada ? 'PAGADA' : 'PENDIENTE';
            const fechaPago = pagada ? fvStr : null;
            db.run(`INSERT INTO cuotas (id, pension_id, numero_cuota, fecha_vencimiento, monto, mora, monto_pagado, saldo_pendiente, estado, fecha_pago, comprobante_pago, metodo_pago, observaciones) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`, [cuotaId, pensionId, i + 1, fvStr, monto, 0, montoPagado, saldo, cuotaEstado, fechaPago, pagada ? `REC-${String(pagoId).padStart(4, '0')}` : null, pagada ? 'EFECTIVO' : null, `Cuota ${i + 1}`]);
            if (pagada) {
                db.run(`INSERT INTO pagos (id, estudiante_id, cuota_id, fecha_pago, monto, tipo_pago, medio_pago, referencia, estado) VALUES (?,?,?,?,?,?,?,?,?)`, [pagoId, estId, cuotaId, fvStr, monto, 'PENSION', 'EFECTIVO', `REC-${String(pagoId).padStart(4, '0')}`, 'COMPLETADO']);
                pagoId++;
            }
            cuotaId++;
        }
        pensionId++;
    });

    const fichas = [
        [1, 'O+', 'Penicilina', null, null, null, 'Rosa Gomez', '987654321', 'Madre', 'Rímac Salud', 'POL001', 'Dr. Perez', '987111000', 'Sin observaciones'],
        [2, 'A+', null, 'Asma', 'Inhalador', null, 'Luis Lopez', '987654322', 'Padre', 'Pacífico', 'POL002', 'Dr. Ruiz', '987111001', 'Llevar inhalador'],
        [3, 'B+', null, null, null, null, 'Carmen Torres', '987654323', 'Madre', 'Rímac Salud', 'POL003', 'Dr. Perez', '987111002', null],
        [5, 'O-', 'Mariscos', null, null, null, 'Ana Castillo', '987654324', 'Madre', 'Mapfre', 'POL004', 'Dr. Vargas', '987111003', 'Alergia severa a mariscos'],
    ];
    let fichaId = 1;
    fichas.forEach((f) => db.run(`INSERT INTO fichas_medicas (id, estudiante_id, tipo_sangre, alergias, condiciones_medicas, medicamentos_actuales, discapacidades, contacto_emergencia_nombre, contacto_emergencia_telefono, contacto_emergencia_relacion, seguro_medico, numero_poliza, medico_tratante, telefono_medico, observaciones) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [fichaId++, ...f]));
}

/* ------------------------------------------------------------------ */
/* SCHEMA                                                              */
/* ------------------------------------------------------------------ */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sucursales (
    id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, zona TEXT NOT NULL,
    direccion TEXT, telefono TEXT, email TEXT, horario_apertura TEXT DEFAULT '07:00',
    horario_cierre TEXT DEFAULT '15:00', activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, nombres TEXT,
    apellidos TEXT, rol TEXT DEFAULT 'ADMIN', foto_url TEXT, ultimo_login TEXT,
    activo INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS grados (
    id INTEGER PRIMARY KEY AUTOINCREMENT, codigo TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL, nivel TEXT, orden INTEGER DEFAULT 0, activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS secciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT, codigo TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL, letra TEXT NOT NULL, grado_id INTEGER,
    capacidad_maxima INTEGER DEFAULT 30, activo INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS estudiantes (
    id INTEGER PRIMARY KEY AUTOINCREMENT, codigo TEXT UNIQUE NOT NULL,
    nombres TEXT NOT NULL, apellidos TEXT NOT NULL, fecha_nacimiento TEXT NOT NULL,
    genero TEXT, tipo_documento TEXT DEFAULT 'DNI', numero_documento TEXT UNIQUE NOT NULL,
    direccion TEXT, telefono TEXT, email TEXT, foto_url TEXT, fecha_ingreso TEXT,
    estado TEXT DEFAULT 'ACTIVO', grado_id INTEGER, seccion_id INTEGER, sucursal_id INTEGER, activo INTEGER DEFAULT 1,
    lugar_nacimiento TEXT, nacionalidad TEXT DEFAULT 'Peruana', idioma_domicilio TEXT,
    padre_nombre TEXT, padre_apellidos TEXT, padre_telefono TEXT, padre_email TEXT, padre_ocupacion TEXT,
    madre_nombre TEXT, madre_apellidos TEXT, madre_telefono TEXT, madre_email TEXT, madre_ocupacion TEXT,
    encargado_nombre TEXT, encargado_apellidos TEXT, encargado_parentesco TEXT,
    encargado_telefono TEXT, encargado_email TEXT, encargado_direccion TEXT, encargado_ocupacion TEXT,
    encargado_documento_tipo TEXT, encargado_documento_numero TEXT,
    encargado_foto_frontal TEXT, encargado_foto_posterior TEXT,
    creado_por TEXT, observaciones_generales TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS docentes (
    id INTEGER PRIMARY KEY AUTOINCREMENT, codigo TEXT UNIQUE NOT NULL,
    nombres TEXT NOT NULL, apellidos TEXT NOT NULL, fecha_nacimiento TEXT,
    tipo_documento TEXT DEFAULT 'DNI', numero_documento TEXT UNIQUE NOT NULL,
    direccion TEXT, telefono TEXT, email TEXT, foto_url TEXT, especialidad TEXT,
    fecha_ingreso TEXT, estado TEXT DEFAULT 'ACTIVO', sucursal_id INTEGER, activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS cursos (
    id INTEGER PRIMARY KEY AUTOINCREMENT, codigo TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL, descripcion TEXT, horas_semanales INTEGER DEFAULT 4,
    grado_id INTEGER, docente_id INTEGER, sucursal_id INTEGER, activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS evaluaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT, codigo TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL, descripcion TEXT, curso_id INTEGER,
    tipo TEXT DEFAULT 'PRACTICA', ponderacion REAL DEFAULT 1.0, puntaje_maximo REAL DEFAULT 20.00,
    fecha_publicacion TEXT, fecha_cierre TEXT, estado TEXT DEFAULT 'PENDIENTE',
    activo INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS notas (
    id INTEGER PRIMARY KEY AUTOINCREMENT, estudiante_id INTEGER, evaluacion_id INTEGER,
    nota REAL, nota_letra TEXT, comentario TEXT, estado TEXT DEFAULT 'REGISTRADA',
    publicado INTEGER DEFAULT 0, fecha_publicacion TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS asistencias (
    id INTEGER PRIMARY KEY AUTOINCREMENT, estudiante_id INTEGER, curso_id INTEGER,
    fecha TEXT NOT NULL, tipo TEXT DEFAULT 'P', justificacion TEXT, observaciones TEXT,
    registrado_por INTEGER, fecha_hora TEXT, bloqueado INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS horarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT, estudiante_id INTEGER, curso_id INTEGER,
    dia_semana TEXT NOT NULL, hora_inicio TEXT NOT NULL, hora_fin TEXT NOT NULL,
    aula TEXT, docente_nombre TEXT, observaciones TEXT, activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS horarios_generales (
    id INTEGER PRIMARY KEY AUTOINCREMENT, sucursal_id INTEGER, grado_id INTEGER,
    seccion_id INTEGER, curso_id INTEGER, docente_id INTEGER,
    dia_semana TEXT NOT NULL, hora_inicio TEXT NOT NULL, hora_fin TEXT NOT NULL,
    aula TEXT, materia TEXT, observaciones TEXT, activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pensiones (
    id INTEGER PRIMARY KEY AUTOINCREMENT, estudiante_id INTEGER, mes TEXT NOT NULL,
    monto REAL NOT NULL, fecha_vencimiento TEXT, estado TEXT DEFAULT 'PENDIENTE',
    observaciones TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS cuotas (
    id INTEGER PRIMARY KEY AUTOINCREMENT, pension_id INTEGER, numero_cuota INTEGER NOT NULL,
    fecha_vencimiento TEXT NOT NULL, monto REAL NOT NULL, mora REAL DEFAULT 0,
    monto_pagado REAL DEFAULT 0, saldo_pendiente REAL DEFAULT 0, estado TEXT DEFAULT 'PENDIENTE',
    fecha_pago TEXT, comprobante_pago TEXT, metodo_pago TEXT, observaciones TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pagos (
    id INTEGER PRIMARY KEY AUTOINCREMENT, estudiante_id INTEGER, cuota_id INTEGER,
    fecha_pago TEXT NOT NULL, monto REAL NOT NULL, tipo_pago TEXT DEFAULT 'PENSION',
    medio_pago TEXT DEFAULT 'EFECTIVO', referencia TEXT, estado TEXT DEFAULT 'COMPLETADO',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS fichas_medicas (
    id INTEGER PRIMARY KEY AUTOINCREMENT, estudiante_id INTEGER NOT NULL UNIQUE,
    tipo_sangre TEXT, alergias TEXT, condiciones_medicas TEXT, medicamentos_actuales TEXT,
    discapacidades TEXT, contacto_emergencia_nombre TEXT, contacto_emergencia_telefono TEXT,
    contacto_emergencia_relacion TEXT, seguro_medico TEXT, numero_poliza TEXT,
    medico_tratante TEXT, telefono_medico TEXT, observaciones TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS auditoria (
    id INTEGER PRIMARY KEY AUTOINCREMENT, usuario_id INTEGER, ip_address TEXT,
    user_agent TEXT, modulo TEXT NOT NULL, accion TEXT NOT NULL, tabla_afectada TEXT,
    id_registro INTEGER, datos_anteriores TEXT, datos_nuevos TEXT, descripcion TEXT,
    fecha_evento TEXT DEFAULT CURRENT_TIMESTAMP
);
`;

/* ------------------------------------------------------------------ */
/* INITIALIZATION                                                      */
/* ------------------------------------------------------------------ */

export async function initDatabase() {
    if (db) return db;
    SQL = await initSqlJs({ locateFile: (file) => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.14.1/${file}` });
    db = new SQL.Database();
    db.run('PRAGMA foreign_keys = OFF;');
    db.run('PRAGMA journal_mode = MEMORY;');
    execMulti(SCHEMA);
    seedDatabase();
    console.log('✅ [BrowserDB] SQLite (sql.js) inicializada y poblada con datos demo');
    return db;
}

export function getDb() { return db; }

/** Await this to ensure the DB is ready before first query. */
export function ensureReady() {
    if (!ready) ready = initDatabase();
    return ready;
}

export default { promisePool, initDatabase, ensureReady, getDb };
