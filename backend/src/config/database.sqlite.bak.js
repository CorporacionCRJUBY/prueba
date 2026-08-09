/**
 * ============================================
 * DATABASE CONFIGURATION — SQLite (sql.js) backend
 * ============================================
 * Provides a mysql2-compatible interface around an in-memory SQLite
 * database so the existing models (which use MySQL SQL) work unchanged.
 *
 * All MySQL-specific syntax (CONCAT, DATE_FORMAT, CURDATE, NOW, YEAR,
 * MONTH, DATEDIFF, DATE_SUB, CAST AS UNSIGNED, SUBSTRING, LENGTH,
 * AUTO_INCREMENT, INSERT IGNORE, FOR UPDATE, ON UPDATE CURRENT_TIMESTAMP)
 * is translated to SQLite equivalents at runtime.
 *
 * Returns [rows, fields] just like mysql2's promisePool.query().
 */

import initSqlJs from 'sql.js';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let SQL = null;
let db = null;

/* ------------------------------------------------------------------ */
/* SQL TRANSLATOR: MySQL -> SQLite                                     */
/* ------------------------------------------------------------------ */

function translateSql(sql) {
    let s = sql;

    // 1) Placeholders: MySQL uses ?, sqlite also uses ? — keep as is.

    // 2) Remove FOR UPDATE (SQLite locks the whole db anyway)
    s = s.replace(/\bFOR\s+UPDATE\b/gi, '');

    // 3) INSERT IGNORE -> INSERT OR IGNORE
    s = s.replace(/\bINSERT\s+IGNORE\b/gi, 'INSERT OR IGNORE');

    // 4) CONCAT(a, b, ...) -> (a || b || ...)
    //    Handle nested by simple repeated regex until no CONCAT remains.
    let prev;
    do {
        prev = s;
        s = s.replace(/CONCAT\s*\(([^()]*)\)/gi, (m, args) => {
            const parts = args.split(',').map((p) => p.trim());
            return '(' + parts.join(' || ') + ')';
        });
    } while (s !== prev && /CONCAT\s*\(/i.test(s));

    // 5) DATE_FORMAT(col, fmt) -> strftime(translated_fmt, col)
    //    SQLite strftime does NOT support %b (abbreviated month name) or %M
    //    (full month name). When those appear, we build a concatenation that
    //    uses a CASE expression to produce the month abbreviation/name, so the
    //    output matches MySQL semantics.
    s = s.replace(/DATE_FORMAT\s*\(\s*([^,]+?)\s*,\s*'([^']*)'\s*\)/gi, (m, col, fmt) => {
        // Map MySQL format specifiers to SQLite strftime equivalents.
        // %b -> abbreviated month name, %M -> full month name (NOT supported
        // by SQLite strftime, handled specially below).
        const hasAbbrMonth = /%b/.test(fmt);
        const hasFullMonth = /%M/.test(fmt);
        if (!hasAbbrMonth && !hasFullMonth) {
            let f = fmt
                .replace(/%Y/g, '%Y')
                .replace(/%y/g, '%y')
                .replace(/%m/g, '%m')
                .replace(/%d/g, '%d')
                .replace(/%H/g, '%H')
                .replace(/%i/g, '%M')
                .replace(/%s/g, '%S');
            return `strftime('${f}', ${col})`;
        }
        // Build a concatenation expression piece by piece.
        // SQLite CASE for abbreviated month name (%b):
        const abbrCase = `(CASE CAST(strftime('%m',${col}) AS INTEGER) ` +
            `WHEN 1 THEN 'Jan' WHEN 2 THEN 'Feb' WHEN 3 THEN 'Mar' ` +
            `WHEN 4 THEN 'Apr' WHEN 5 THEN 'May' WHEN 6 THEN 'Jun' ` +
            `WHEN 7 THEN 'Jul' WHEN 8 THEN 'Aug' WHEN 9 THEN 'Sep' ` +
            `WHEN 10 THEN 'Oct' WHEN 11 THEN 'Nov' WHEN 12 THEN 'Dec' END)`;
        // SQLite CASE for full month name (%M):
        const fullCase = `(CASE CAST(strftime('%m',${col}) AS INTEGER) ` +
            `WHEN 1 THEN 'January' WHEN 2 THEN 'February' WHEN 3 THEN 'March' ` +
            `WHEN 4 THEN 'April' WHEN 5 THEN 'May' WHEN 6 THEN 'June' ` +
            `WHEN 7 THEN 'July' WHEN 8 THEN 'August' WHEN 9 THEN 'September' ` +
            `WHEN 10 THEN 'October' WHEN 11 THEN 'November' WHEN 12 THEN 'December' END)`;
        // Walk the format string left-to-right, emitting literal text or
        // strftime()/CASE expressions joined with ||.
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
                // unknown specifier -> keep literal
                buf += c;
            } else {
                buf += c;
            }
        }
        flush();
        return '(' + parts.join(' || ') + ')';
    });

    // 6) CURDATE() -> date('now','localtime')  (do BEFORE YEAR/MONTH so parens balance)
    s = s.replace(/\bCURDATE\s*\(\s*\)/gi, "date('now','localtime')");

    // 7) NOW() -> datetime('now','localtime')
    s = s.replace(/\bNOW\s*\(\s*\)/gi, "datetime('now','localtime')");

    // 8) YEAR(x) -> CAST(strftime('%Y', x) AS INTEGER)
    //    Use a greedy-safe approach: match YEAR( then everything up to the matching close paren
    //    by replacing from innermost. Since the arg is usually a column or a date() call,
    //    we match YEAR( ... ) where ... has balanced parens via a manual scan.
    s = replaceFunctionCall(s, 'YEAR', (arg) => `CAST(strftime('%Y',${arg}) AS INTEGER)`);
    // 9) MONTH(x) -> CAST(strftime('%m', x) AS INTEGER)
    s = replaceFunctionCall(s, 'MONTH', (arg) => `CAST(strftime('%m',${arg}) AS INTEGER)`);

    // 10) DATEDIFF(a, b) -> (julianday(a) - julianday(b))
    s = replaceFunctionCall(s, 'DATEDIFF', (arg) => {
        // arg is "a, b" — split on top-level comma
        const parts = splitTopLevel(arg, ',');
        if (parts.length === 2) {
            return `(CAST(julianday(${parts[0].trim()}) - julianday(${parts[1].trim()}) AS INTEGER))`;
        }
        return `(julianday(${arg}))`;
    });

    // 11) DATE_SUB(d, INTERVAL n MONTH/DAY) -> date(d, '-n months'/'-n days')
    //     Handle nested parens in d and bound ? for n.
    s = replaceFunctionCall(s, 'DATE_SUB', (arg) => {
        // arg = "d, INTERVAL n UNIT"
        const m = arg.match(/^([^,]+(?:\([^)]*\)[^,]*)*),\s*INTERVAL\s+(\d+|\?)\s+(MONTH|DAY)\s*$/i);
        if (m) {
            const d = m[1].trim();
            const n = m[2];
            const unit = m[3].toUpperCase();
            const unitWord = unit === 'MONTH' ? 'months' : 'days';
            if (n === '?') {
                return `date(${d}, '-' || ? || ' ${unitWord}')`;
            }
            return `date(${d}, '-${n} ${unitWord}')`;
        }
        return `DATE_SUB(${arg})`;
    });

    // 12) SUBSTRING -> substr, LENGTH -> length, CAST(... AS UNSIGNED) -> INTEGER
    s = s.replace(/\bSUBSTRING\s*\(/gi, 'substr(');
    s = s.replace(/\bLENGTH\s*\(/gi, 'length(');
    s = s.replace(/CAST\s*\(([^)]*?)\s+AS\s+UNSIGNED\s*\)/gi, 'CAST($1 AS INTEGER)');

    // 13) ON UPDATE CURRENT_TIMESTAMP — not supported by SQLite; remove from CREATE TABLE
    s = s.replace(/ON\s+UPDATE\s+CURRENT_TIMESTAMP/gi, '');

    // 14) ENUM(...) -> TEXT
    s = s.replace(/ENUM\s*\([^)]*\)/gi, 'TEXT');

    // 15) AUTO_INCREMENT -> AUTOINCREMENT
    s = s.replace(/\bAUTO_INCREMENT\b/gi, 'AUTOINCREMENT');

    // 16) BOOLEAN -> INTEGER
    s = s.replace(/\bBOOLEAN\b/gi, 'INTEGER');

    // 17) type conversions (DDL only — do NOT touch function calls like
    //     datetime('now','localtime') or date('now','localtime') that were
    //     produced by the NOW()/CURDATE() translations above). We use a
    //     negative lookahead for '(' so we only match column type names.
    s = s.replace(/\bDATETIME\b(?!\s*\()/gi, 'TEXT');
    s = s.replace(/\bTIMESTAMP\b(?!\s*\()/gi, 'TEXT');
    s = s.replace(/\bDATE\b(?!\s*_|\s*FORMAT|\s*\(|s)/gi, 'TEXT');
    s = s.replace(/\bDECIMAL\s*\(\s*\d+\s*,\s*\d+\s*\)/gi, 'REAL');
    s = s.replace(/\bDECIMAL\b/gi, 'REAL');
    s = s.replace(/\bINT\b(?!\s*EGER)/gi, 'INTEGER');
    s = s.replace(/\bVARCHAR\s*\(\s*\d+\s*\)/gi, 'TEXT');
    s = s.replace(/\bVARCHAR\b/gi, 'TEXT');

    // 18) UNIQUE KEY / KEY
    s = s.replace(/UNIQUE\s+KEY\s+\w+\s*\(([^)]+)\)/gi, 'UNIQUE ($1)');
    s = s.replace(/\bKEY\s+\w+\s*\(([^)]+)\)/gi, '');

    // 19-22) database-level statements
    s = s.replace(/^(DROP|CREATE)\s+DATABASE.*$/gmi, '');
    s = s.replace(/^USE\s+\w+.*$/gmi, '');

    return s;
}

/**
 * Replace a function call FUNC( ... ) where ... may contain nested parens,
 * by scanning for the matching closing paren. `replacer` receives the inner
 * argument string (without outer parens).
 */
function replaceFunctionCall(str, funcName, replacer) {
    const re = new RegExp('\\b' + funcName + '\\s*\\(', 'gi');
    let result = '';
    let last = 0;
    let m;
    while ((m = re.exec(str)) !== null) {
        const start = m.index;
        const openParen = m.index + m[0].length - 1; // index of '('
        // find matching close paren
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

/** Split a string on a delimiter, ignoring delimiters inside parens. */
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


/* ------------------------------------------------------------------ */
/* RESULT ADAPTERS                                                     */
/* ------------------------------------------------------------------ */

function rowsFromResult(stmt) {
    const cols = stmt.getColumnNames();
    const out = [];
    while (stmt.step()) {
        const vals = stmt.get();
        const row = {};
        for (let i = 0; i < cols.length; i++) {
            row[cols[i]] = vals[i];
        }
        out.push(row);
    }
    stmt.free();
    return out;
}

// Normalize values that SQLite returns differently than MySQL consumers expect.
function normalizeRows(rows) {
    return rows.map((row) => {
        const r = {};
        for (const [k, v] of Object.entries(row)) {
            r[k] = v;
        }
        return r;
    });
}

/* ------------------------------------------------------------------ */
/* CORE QUERY EXECUTION (mysql2-compatible)                            */
/* ------------------------------------------------------------------ */

async function runQuery(sql, params = []) {
    if (!db) throw new Error('Database not initialized');
    const translated = translateSql(sql);

    // Coerce params: mysql2 sends numbers as numbers; SQLite handles both.
    // Handle booleans -> 0/1, Date objects -> ISO strings (sql.js cannot bind
    // native Date objects, only strings/numbers/blobs/null).
    const safeParams = (params || []).map((p) => {
        if (typeof p === 'boolean') return p ? 1 : 0;
        if (p instanceof Date) {
            // Use date-only for midnight UTC, otherwise full ISO
            return p.toISOString();
        }
        return p;
    });

    try {
        const stmt = db.prepare(translated);
        stmt.bind(safeParams);

        const rows = rowsFromResult(stmt);

        // Determine result metadata for INSERT/UPDATE/DELETE
        const trimmed = translated.trim().toUpperCase();
        let insertId = null;
        let affectedRows = 0;
        let changedRows = 0;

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

        const result = {
            insertId,
            affectedRows,
            changedRows,
            fieldCount: 0,
        };

        // For SELECT queries, return [rows, []]; for INSERT/UPDATE/DELETE, return [result, []]
        if (trimmed.startsWith('SELECT') || trimmed.startsWith('PRAGMA') || trimmed.startsWith('WITH')) {
            return [normalizeRows(rows), []];
        }
        return [result, []];
    } catch (err) {
        // sql.js sometimes throws strings or objects without .message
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
    async beginTransaction() {
        db.run('BEGIN');
        return true;
    }
    async commit() {
        db.run('COMMIT');
        return true;
    }
    async rollback() {
        try { db.run('ROLLBACK'); } catch (_) {}
        return true;
    }
    async query(sql, params) {
        return runQuery(sql, params);
    }
    async execute(sql, params) {
        return runQuery(sql, params);
    }
    release() {}
}

const mockPool = {
    async query(sql, params) {
        return runQuery(sql, params);
    },
    async execute(sql, params) {
        return runQuery(sql, params);
    },
    async getConnection() {
        return new Connection();
    },
    promise() {
        return mockPool;
    },
    // sql.js synchronous-ish escape for raw use
    escape(value) {
        if (value === null || value === undefined) return 'NULL';
        if (typeof value === 'number') return String(value);
        if (typeof value === 'boolean') return value ? '1' : '0';
        return "'" + String(value).replace(/'/g, "''") + "'";
    },
};

export const pool = mockPool;
export const promisePool = mockPool;

/* ------------------------------------------------------------------ */
/* SCHEMA + SEED                                                       */
/* ------------------------------------------------------------------ */

function execMulti(sqlText) {
    // sql.js db.exec handles multiple statements (no params)
    db.exec(sqlText);
}

function seedDatabase() {
    // Users with bcrypt-hashed passwords (all use "Admin123!" for demo simplicity,
    // plus role-specific ones noted in README). We hash synchronously-ish via bcrypt.
    const hash = (pw) => bcrypt.hashSync(pw, 10);
    const pwAdmin = hash('Admin123!');
    const pwDirector = hash('Director123!');
    const pwDocente = hash('Docente123!');
    const pwEstudiante = hash('Estudiante123!');

    const now = new Date().toISOString();

    // ---------- USUARIOS ----------
    const usuarios = [
        [1, 'superadmin', 'superadmin@academix.com', pwAdmin, 'Super', 'Admin', 'SUPER_ADMIN', now, 1, now],
        [2, 'admin', 'admin@academix.com', pwAdmin, 'Administrador', 'Sistema', 'ADMIN', now, 1, now],
        [3, 'director', 'director@academix.com', pwDirector, 'Carlos', 'Mendoza', 'DIRECTOR', now, 1, now],
        [4, 'coordinador', 'coordinador@academix.com', pwAdmin, 'Laura', 'Fernandez', 'COORDINADOR', now, 1, now],
        [5, 'secretaria', 'secretaria@academix.com', pwAdmin, 'Marta', 'Suarez', 'SECRETARIA', now, 1, now],
        [6, 'docente', 'docente@academix.com', pwDocente, 'Jorge Luis', 'Gomez', 'DOCENTE', now, 1, now],
        [7, 'docente2', 'docente2@academix.com', pwDocente, 'Ana Maria', 'Martinez', 'DOCENTE', now, 1, now],
        [8, 'estudiante', 'estudiante@academix.com', pwEstudiante, 'Carlos Andres', 'Perez Gomez', 'ESTUDIANTE', now, 1, now],
    ];
    usuarios.forEach((u) => {
        db.run(
            `INSERT INTO usuarios (id, username, email, password, nombres, apellidos, rol, ultimo_login, activo, created_at)
             VALUES (?,?,?,?,?,?,?,?,?,?)`,
            u
        );
    });

    // ---------- GRADOS ----------
    const grados = [
        [1, '1P', '1° Primaria', 'Primaria', 1, 1],
        [2, '2P', '2° Primaria', 'Primaria', 2, 1],
        [3, '3P', '3° Primaria', 'Primaria', 3, 1],
        [4, '4P', '4° Primaria', 'Primaria', 4, 1],
        [5, '5P', '5° Primaria', 'Primaria', 5, 1],
        [6, '6P', '6° Primaria', 'Primaria', 6, 1],
        [7, '1S', '1° Secundaria', 'Secundaria', 7, 1],
        [8, '2S', '2° Secundaria', 'Secundaria', 8, 1],
        [9, '3S', '3° Secundaria', 'Secundaria', 9, 1],
        [10, '4S', '4° Secundaria', 'Secundaria', 10, 1],
        [11, '5S', '5° Secundaria', 'Secundaria', 11, 1],
    ];
    grados.forEach((g) => {
        db.run(
            `INSERT INTO grados (id, codigo, nombre, nivel, orden, activo) VALUES (?,?,?,?,?,?)`,
            g
        );
    });

    // ---------- SECCIONES ----------
    const secciones = [
        [1, '7-A', '1° Secundaria A', 'A', 7, 30, 1],
        [2, '7-B', '1° Secundaria B', 'B', 7, 30, 1],
        [3, '8-A', '2° Secundaria A', 'A', 8, 30, 1],
        [4, '8-B', '2° Secundaria B', 'B', 8, 30, 1],
        [5, '9-A', '3° Secundaria A', 'A', 9, 30, 1],
        [6, '9-B', '3° Secundaria B', 'B', 9, 30, 1],
        [7, '10-A', '4° Secundaria A', 'A', 10, 30, 1],
        [8, '11-A', '5° Secundaria A', 'A', 11, 30, 1],
    ];
    secciones.forEach((s) => {
        db.run(
            `INSERT INTO secciones (id, codigo, nombre, letra, grado_id, capacidad_maxima, activo) VALUES (?,?,?,?,?,?,?)`,
            s
        );
    });

    // ---------- DOCENTES ----------
    const docentes = [
        [1, 'DOC001', 'Jorge Luis', 'Gomez', '1985-04-12', 'DNI', '40123456', 'Av. Lima 123', '987654321', 'jorge.gomez@academix.edu', null, 'Matemáticas', '2018-03-01', 'ACTIVO', 1],
        [2, 'DOC002', 'Ana Maria', 'Martinez', '1990-07-22', 'DNI', '40123457', 'Av. Lima 456', '987654322', 'ana.martinez@academix.edu', null, 'Historia', '2019-03-01', 'ACTIVO', 1],
        [3, 'DOC003', 'Carlos', 'Vargas', '1982-11-03', 'DNI', '40123458', 'Av. Lima 789', '987654323', 'carlos.vargas@academix.edu', null, 'Ciencias', '2020-03-01', 'ACTIVO', 1],
        [4, 'DOC004', 'Sofia', 'Reyes', '1988-09-15', 'DNI', '40123459', 'Av. Lima 101', '987654324', 'sofia.reyes@academix.edu', null, 'Lenguaje', '2021-03-01', 'ACTIVO', 1],
        [5, 'DOC005', 'Miguel', 'Torres', '1979-06-30', 'DNI', '40123460', 'Av. Lima 202', '987654325', 'miguel.torres@academix.edu', null, 'Educación Física', '2015-03-01', 'ACTIVO', 1],
        [6, 'DOC006', 'Patricia', 'Diaz', '1991-02-18', 'DNI', '40123461', 'Av. Lima 303', '987654326', 'patricia.diaz@academix.edu', null, 'Inglés', '2022-03-01', 'ACTIVO', 1],
        [7, 'DOC007', 'Roberto', 'Castillo', '1984-12-05', 'DNI', '40123462', 'Av. Lima 404', '987654327', 'roberto.castillo@academix.edu', null, 'Geografía', '2017-03-01', 'INACTIVO', 1],
    ];
    docentes.forEach((d) => {
        db.run(
            `INSERT INTO docentes (id, codigo, nombres, apellidos, fecha_nacimiento, tipo_documento, numero_documento, direccion, telefono, email, foto_url, especialidad, fecha_ingreso, estado, activo)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            d
        );
    });

    // ---------- ESTUDIANTES ----------
    const estBase = [
        // [id, codigo, nombres, apellidos, fechaNac, genero, tipoDoc, numDoc, direccion, telefono, email, fechaIngreso, estado, grado_id, seccion_id]
        [1, 'EST-2024-0001', 'Carlos Andrés', 'Perez Gomez', '2011-05-14', 'M', 'DNI', '70123456', 'Av. Sol 123', '987111111', 'carlos.perez@student.com', '2024-03-01', 'ACTIVO', 9, 5],
        [2, 'EST-2024-0002', 'Maria Fernanda', 'Lopez Silva', '2011-08-22', 'F', 'DNI', '70123457', 'Av. Sol 456', '987111112', 'maria.lopez@student.com', '2024-03-01', 'ACTIVO', 9, 5],
        [3, 'EST-2024-0003', 'Juan Diego', 'Garcia Torres', '2010-02-10', 'M', 'DNI', '70123458', 'Av. Sol 789', '987111113', 'juan.garcia@student.com', '2023-03-01', 'ACTIVO', 10, 7],
        [4, 'EST-2024-0004', 'Lucia', 'Ramirez Paz', '2013-11-05', 'F', 'DNI', '70123459', 'Av. Sol 101', '987111114', 'lucia.ramirez@student.com', '2025-03-01', 'INACTIVO', 7, 1],
        [5, 'EST-2024-0005', 'Pedro', 'Castillo Ruiz', '2009-07-30', 'M', 'DNI', '70123460', 'Av. Sol 202', '987111115', 'pedro.castillo@student.com', '2022-03-01', 'ACTIVO', 11, 8],
        [6, 'EST-2024-0006', 'Ana Sofia', 'Vargas Diaz', '2012-04-18', 'F', 'DNI', '70123461', 'Av. Sol 303', '987111116', 'ana.vargas@student.com', '2024-03-01', 'ACTIVO', 8, 3],
        [7, 'EST-2024-0007', 'Luis', 'Mendoza Castro', '2011-09-12', 'M', 'DNI', '70123462', 'Av. Sol 404', '987111117', 'luis.mendoza@student.com', '2024-03-01', 'RETIRADO', 9, 6],
        [8, 'EST-2024-0008', 'Camila', 'Rojas Peña', '2010-12-25', 'F', 'DNI', '70123463', 'Av. Sol 505', '987111118', 'camila.rojas@student.com', '2023-03-01', 'ACTIVO', 10, 7],
        [9, 'EST-2024-0009', 'Diego', 'Flores Quispe', '2011-01-19', 'M', 'DNI', '70123464', 'Av. Sol 606', '987111119', 'diego.flores@student.com', '2024-03-01', 'ACTIVO', 9, 5],
        [10, 'EST-2024-0010', 'Valeria', 'Cruz Salazar', '2012-03-08', 'F', 'DNI', '70123465', 'Av. Sol 707', '987111120', 'valeria.cruz@student.com', '2024-03-01', 'ACTIVO', 8, 3],
        [11, 'EST-2024-0011', 'Mateo', 'Aguilar Rios', '2011-06-27', 'M', 'DNI', '70123466', 'Av. Sol 808', '987111121', 'mateo.aguilar@student.com', '2024-03-01', 'ACTIVO', 9, 5],
        [12, 'EST-2024-0012', 'Sofia', 'Mendoza Lara', '2010-10-14', 'F', 'DNI', '70123467', 'Av. Sol 909', '987111122', 'sofia.mendoza@student.com', '2023-03-01', 'ACTIVO', 10, 7],
    ];
    estBase.forEach((e) => {
        db.run(
            `INSERT INTO estudiantes (id, codigo, nombres, apellidos, fecha_nacimiento, genero, tipo_documento, numero_documento, direccion, telefono, email, fecha_ingreso, estado, grado_id, seccion_id, activo)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`,
            e
        );
    });

    // ---------- CURSOS ----------
    const cursos = [
        // [id, codigo, nombre, descripcion, horas, grado_id, docente_id, activo]
        [1, 'CUR001', 'Álgebra', 'Fundamentos de álgebra', 4, 9, 1, 1],
        [2, 'CUR002', 'Historia Universal', 'Historia del mundo', 3, 9, 2, 1],
        [3, 'CUR003', 'Biología', 'Estudio de los seres vivos', 4, 10, 3, 1],
        [4, 'CUR004', 'Literatura', 'Análisis literario', 5, 11, 4, 1],
        [5, 'CUR005', 'Geometría', 'Figuras y cuerpos geométricos', 4, 7, 1, 1],
        [6, 'CUR006', 'Educación Física', 'Desarrollo físico', 2, 8, 5, 1],
        [7, 'CUR007', 'Inglés', 'Idioma inglés básico', 3, 9, 6, 1],
        [8, 'CUR008', 'Geografía', 'Geografía del Perú', 3, 10, 7, 1],
    ];
    cursos.forEach((c) => {
        db.run(
            `INSERT INTO cursos (id, codigo, nombre, descripcion, horas_semanales, grado_id, docente_id, activo) VALUES (?,?,?,?,?,?,?,?)`,
            c
        );
    });

    // ---------- EVALUACIONES ----------
    const evaluaciones = [
        // [id, codigo, nombre, descripcion, curso_id, tipo, ponderacion, puntaje_max, fecha_pub, fecha_cierre, estado, activo]
        [1, 'EV001', 'Examen Parcial 1', 'Examen del primer bimestre', 1, 'EXAMEN', 30, 20, '2024-04-15', '2024-04-20', 'PUBLICADA', 1],
        [2, 'EV002', 'Práctica 1', 'Práctica calificada de álgebra', 1, 'PRACTICA', 10, 20, '2024-04-10', null, 'CALIFICADA', 1],
        [3, 'EV003', 'Examen de Historia', 'Evaluación de historia universal', 2, 'EXAMEN', 30, 20, '2024-05-01', '2024-05-05', 'PUBLICADA', 1],
        [4, 'EV004', 'Proyecto Final Biología', 'Proyecto integrador', 3, 'PROYECTO', 40, 20, '2024-06-15', '2024-06-30', 'PROGRAMADA', 1],
        [5, 'EV005', 'Ensayo Literatura', 'Análisis de obra', 4, 'EXAMEN', 25, 20, '2024-05-20', '2024-05-25', 'BORRADOR', 1],
    ];
    evaluaciones.forEach((e) => {
        db.run(
            `INSERT INTO evaluaciones (id, codigo, nombre, descripcion, curso_id, tipo, ponderacion, puntaje_maximo, fecha_publicacion, fecha_cierre, estado, activo)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
            e
        );
    });

    // ---------- NOTAS ----------
    const notasData = [
        // [estudiante_id, evaluacion_id, nota, nota_letra, estado]
        [1, 1, 16, 'B', 'REGISTRADA'],
        [2, 1, 18, 'A', 'REGISTRADA'],
        [9, 1, 14, 'C', 'REGISTRADA'],
        [11, 1, 11, 'D', 'REGISTRADA'],
        [1, 2, 17, 'A', 'REGISTRADA'],
        [2, 2, 19, 'A', 'REGISTRADA'],
        [9, 2, 15, 'B', 'REGISTRADA'],
        [1, 3, 13, 'C', 'REGISTRADA'],
        [2, 3, 16, 'B', 'REGISTRADA'],
        [3, 3, 12, 'C', 'REGISTRADA'],
        [3, 4, 15, 'B', 'REGISTRADA'],
        [8, 4, 17, 'A', 'REGISTRADA'],
        [12, 4, 14, 'C', 'REGISTRADA'],
    ];
    let notaId = 1;
    notasData.forEach((n) => {
        db.run(
            `INSERT INTO notas (id, estudiante_id, evaluacion_id, nota, nota_letra, estado, publicado)
             VALUES (?,?,?,?,?,?,1)`,
            [notaId++, n[0], n[1], n[2], n[3], n[4]]
        );
    });

    // ---------- ASISTENCIAS ----------
    const today = new Date();
    const fmt = (d) => d.toISOString().split('T')[0];
    const dayAgo = new Date(today.getTime() - 86400000);
    const twoDaysAgo = new Date(today.getTime() - 86400000 * 2);
    const asistencias = [
        // [estudiante_id, curso_id, fecha, tipo, observaciones, justificacion]
        [1, 1, fmt(today), 'P', null, null],
        [2, 1, fmt(today), 'FI', null, null],
        [9, 1, fmt(today), 'T', 'Llegó tarde', null],
        [11, 1, fmt(today), 'FJ', null, 'Cita médica'],
        [1, 2, fmt(dayAgo), 'P', null, null],
        [2, 2, fmt(dayAgo), 'P', null, null],
        [3, 3, fmt(dayAgo), 'T', 'Problemas de transporte', null],
        [5, 4, fmt(twoDaysAgo), 'P', null, null],
        [6, 6, fmt(twoDaysAgo), 'FI', null, null],
        [8, 3, fmt(twoDaysAgo), 'P', null, null],
        [12, 4, fmt(twoDaysAgo), 'FJ', null, 'Viaje familiar'],
        [10, 7, fmt(today), 'P', null, null],
        [4, 5, fmt(dayAgo), 'P', null, null],
    ];
    let asisId = 1;
    asistencias.forEach((a) => {
        db.run(
            `INSERT INTO asistencias (id, estudiante_id, curso_id, fecha, tipo, observaciones, justificacion)
             VALUES (?,?,?,?,?,?,?)`,
            [asisId++, a[0], a[1], a[2], a[3], a[4], a[5]]
        );
    });

    // ---------- PENSIONES + CUOTAS + PAGOS ----------
    // Create a pension per active student for the current year (so YEAR(mes)=YEAR(CURDATE()) matches)
    // and generate 10 cuotas.
    const activeEstudiantes = [1, 2, 3, 5, 6, 8, 9, 10, 11, 12];
    const montoTotal = 1000;
    const nCuotas = 10;
    const montoCuota = montoTotal / nCuotas; // 100
    let pensionId = 1;
    let cuotaId = 1;
    let pagoId = 1;
    const currentYear = new Date().getFullYear();
    const mesInicio = new Date(currentYear, 2, 1); // March of current year

    activeEstudiantes.forEach((estId, idx) => {
        const estadoPension = idx % 4 === 0 ? 'PAGADA' : idx % 3 === 0 ? 'VENCIDA' : 'PENDIENTE';
        const venc = new Date(currentYear, 2, 10).toISOString().split('T')[0];
        db.run(
            `INSERT INTO pensiones (id, estudiante_id, mes, monto, fecha_vencimiento, estado, observaciones)
             VALUES (?,?,?,?,?,?,?)`,
            [pensionId, estId, `${currentYear}-03-01`, montoTotal, venc, estadoPension, 'Pensión ' + currentYear]
        );

        // generate cuotas
        for (let i = 0; i < nCuotas; i++) {
            const fv = new Date(currentYear, 2 + i, 10);
            const fvStr = fv.toISOString().split('T')[0];
            const isLast = i === nCuotas - 1;
            const monto = isLast ? montoTotal - montoCuota * (nCuotas - 1) : montoCuota;
            // mark some cuotas as pagada for variety
            const pagada = estadoPension === 'PAGADA' ? true : i < (idx % 3);
            const montoPagado = pagada ? monto : 0;
            const saldo = pagada ? 0 : monto;
            const cuotaEstado = pagada ? 'PAGADA' : 'PENDIENTE';
            const fechaPago = pagada ? fvStr : null;
            db.run(
                `INSERT INTO cuotas (id, pension_id, numero_cuota, fecha_vencimiento, monto, mora, monto_pagado, saldo_pendiente, estado, fecha_pago, comprobante_pago, metodo_pago, observaciones)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
                [cuotaId, pensionId, i + 1, fvStr, monto, 0, montoPagado, saldo, cuotaEstado, fechaPago, pagada ? `REC-${String(pagoId).padStart(4, '0')}` : null, pagada ? 'EFECTIVO' : null, `Cuota ${i + 1}`]
            );

            if (pagada) {
                db.run(
                    `INSERT INTO pagos (id, estudiante_id, cuota_id, fecha_pago, monto, tipo_pago, medio_pago, referencia, estado)
                     VALUES (?,?,?,?,?,?,?,?,?)`,
                    [pagoId, estId, cuotaId, fvStr, monto, 'PENSION', 'EFECTIVO', `REC-${String(pagoId).padStart(4, '0')}`, 'COMPLETADO']
                );
                pagoId++;
            }
            cuotaId++;
        }
        pensionId++;
    });

    // ---------- FICHAS MÉDICAS ----------
    const fichas = [
        [1, 'O+', 'Penicilina', null, null, null, 'Rosa Gomez', '987654321', 'Madre', 'Rímac Salud', 'POL001', 'Dr. Perez', '987111000', 'Sin observaciones'],
        [2, 'A+', null, 'Asma', 'Inhalador', null, 'Luis Lopez', '987654322', 'Padre', 'Pacífico', 'POL002', 'Dr. Ruiz', '987111001', 'Llevar inhalador'],
        [3, 'B+', null, null, null, null, 'Carmen Torres', '987654323', 'Madre', 'Rímac Salud', 'POL003', 'Dr. Perez', '987111002', null],
        [5, 'O-', 'Mariscos', null, null, null, 'Ana Castillo', '987654324', 'Madre', 'Mapfre', 'POL004', 'Dr. Vargas', '987111003', 'Alergia severa a mariscos'],
    ];
    let fichaId = 1;
    fichas.forEach((f) => {
        db.run(
            `INSERT INTO fichas_medicas (id, estudiante_id, tipo_sangre, alergias, condiciones_medicas, medicamentos_actuales, discapacidades, contacto_emergencia_nombre, contacto_emergencia_telefono, contacto_emergencia_relacion, seguro_medico, numero_poliza, medico_tratante, telefono_medico, observaciones)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            [fichaId++, ...f]
        );
    });
}

/* ------------------------------------------------------------------ */
/* INITIALIZATION                                                      */
/* ------------------------------------------------------------------ */

export async function initDatabase() {
    if (db) return db;

    SQL = await initSqlJs();
    db = new SQL.Database();

    // Disable FK enforcement (we manage integrity in-app, and DELETE order matters)
    db.run('PRAGMA foreign_keys = OFF;');
    db.run('PRAGMA journal_mode = MEMORY;');

    // ---------- CREATE SCHEMA (SQLite types) ----------
    const schema = `
CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    nombres TEXT,
    apellidos TEXT,
    rol TEXT DEFAULT 'ADMIN',
    foto_url TEXT,
    ultimo_login TEXT,
    activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS grados (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL,
    nivel TEXT,
    orden INTEGER DEFAULT 0,
    activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS secciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL,
    letra TEXT NOT NULL,
    grado_id INTEGER,
    capacidad_maxima INTEGER DEFAULT 30,
    activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS estudiantes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT UNIQUE NOT NULL,
    nombres TEXT NOT NULL,
    apellidos TEXT NOT NULL,
    fecha_nacimiento TEXT NOT NULL,
    genero TEXT,
    tipo_documento TEXT DEFAULT 'DNI',
    numero_documento TEXT UNIQUE NOT NULL,
    direccion TEXT,
    telefono TEXT,
    email TEXT,
    foto_url TEXT,
    fecha_ingreso TEXT,
    estado TEXT DEFAULT 'ACTIVO',
    grado_id INTEGER,
    seccion_id INTEGER,
    activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS docentes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT UNIQUE NOT NULL,
    nombres TEXT NOT NULL,
    apellidos TEXT NOT NULL,
    fecha_nacimiento TEXT,
    tipo_documento TEXT DEFAULT 'DNI',
    numero_documento TEXT UNIQUE NOT NULL,
    direccion TEXT,
    telefono TEXT,
    email TEXT,
    foto_url TEXT,
    especialidad TEXT,
    fecha_ingreso TEXT,
    estado TEXT DEFAULT 'ACTIVO',
    activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cursos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    horas_semanales INTEGER DEFAULT 4,
    grado_id INTEGER,
    docente_id INTEGER,
    activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS evaluaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    curso_id INTEGER,
    tipo TEXT DEFAULT 'PRACTICA',
    ponderacion REAL DEFAULT 1.0,
    puntaje_maximo REAL DEFAULT 20.00,
    fecha_publicacion TEXT,
    fecha_cierre TEXT,
    estado TEXT DEFAULT 'PENDIENTE',
    activo INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    estudiante_id INTEGER,
    evaluacion_id INTEGER,
    nota REAL,
    nota_letra TEXT,
    comentario TEXT,
    estado TEXT DEFAULT 'REGISTRADA',
    publicado INTEGER DEFAULT 0,
    fecha_publicacion TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS asistencias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    estudiante_id INTEGER,
    curso_id INTEGER,
    fecha TEXT NOT NULL,
    tipo TEXT DEFAULT 'P',
    justificacion TEXT,
    observaciones TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pensiones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    estudiante_id INTEGER,
    mes TEXT NOT NULL,
    monto REAL NOT NULL,
    fecha_vencimiento TEXT,
    estado TEXT DEFAULT 'PENDIENTE',
    observaciones TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cuotas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pension_id INTEGER,
    numero_cuota INTEGER NOT NULL,
    fecha_vencimiento TEXT NOT NULL,
    monto REAL NOT NULL,
    mora REAL DEFAULT 0,
    monto_pagado REAL DEFAULT 0,
    saldo_pendiente REAL DEFAULT 0,
    estado TEXT DEFAULT 'PENDIENTE',
    fecha_pago TEXT,
    comprobante_pago TEXT,
    metodo_pago TEXT,
    observaciones TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pagos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    estudiante_id INTEGER,
    cuota_id INTEGER,
    fecha_pago TEXT NOT NULL,
    monto REAL NOT NULL,
    tipo_pago TEXT DEFAULT 'PENSION',
    medio_pago TEXT DEFAULT 'EFECTIVO',
    referencia TEXT,
    estado TEXT DEFAULT 'COMPLETADO',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fichas_medicas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    estudiante_id INTEGER NOT NULL UNIQUE,
    tipo_sangre TEXT,
    alergias TEXT,
    condiciones_medicas TEXT,
    medicamentos_actuales TEXT,
    discapacidades TEXT,
    contacto_emergencia_nombre TEXT,
    contacto_emergencia_telefono TEXT,
    contacto_emergencia_relacion TEXT,
    seguro_medico TEXT,
    numero_poliza TEXT,
    medico_tratante TEXT,
    telefono_medico TEXT,
    observaciones TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS auditoria (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id INTEGER,
    ip_address TEXT,
    user_agent TEXT,
    modulo TEXT NOT NULL,
    accion TEXT NOT NULL,
    tabla_afectada TEXT,
    id_registro INTEGER,
    datos_anteriores TEXT,
    datos_nuevos TEXT,
    descripcion TEXT,
    fecha_evento TEXT DEFAULT CURRENT_TIMESTAMP
);
`;
    execMulti(schema);

    // ---------- SEED ----------
    seedDatabase();

    console.log('✅ [DB] SQLite (sql.js) inicializada y poblada con datos demo');
    return db;
}

export async function testConnection() {
    try {
        if (!db) {
            await initDatabase();
        }
        // simple sanity query
        const r = db.exec('SELECT COUNT(*) AS c FROM usuarios');
        const count = r[0] ? r[0].values[0][0] : 0;
        console.log(`✅ [DB] Conexión OK — ${count} usuarios cargados`);
        return true;
    } catch (err) {
        console.error('❌ [DB] Error de conexión:', err.message);
        return false;
    }
}

// Auto-initialize on module load so models can use it immediately.
// (server.js also calls testConnection which will await init if needed.)
await initDatabase();

export default { pool, promisePool, testConnection, initDatabase };
