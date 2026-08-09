const fs = require('fs');
let content = fs.readFileSync('backend/src/controllers/asistenciaController.js', 'utf8');
content = content.replace('const { estudiante_id, curso_id, fecha_desde: req.query.fecha || fecha_inicio, fecha_fin } = req.query;', 'const { estudiante_id, curso_id, fecha_inicio, fecha_fin, fecha } = req.query;');
content = content.replace('fecha_desde: req.query.fecha || fecha_inicio,', 'fecha_desde: fecha || fecha_inicio,');
content = content.replace('fecha_hasta: req.query.fecha || fecha_fin,', 'fecha_hasta: fecha || fecha_fin,');
fs.writeFileSync('backend/src/controllers/asistenciaController.js', content);
