const fs = require('fs');
const content = fs.readFileSync('backend/src/controllers/asistenciaController.js', 'utf8');
const fixed = content.replace('const { estudiante_id, curso_id, fecha_desde: req.query.fecha || fecha_inicio, fecha_fin } = req.query;', 'const { estudiante_id, curso_id, fecha_inicio, fecha_fin, fecha } = req.query;');
fs.writeFileSync('backend/src/controllers/asistenciaController.js', fixed);
