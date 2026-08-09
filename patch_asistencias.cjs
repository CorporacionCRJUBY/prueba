const fs = require('fs');
let content = fs.readFileSync('frontend/src/pages/Docente/Asistencias.jsx', 'utf8');

// Add an isLocked state
content = content.replace('const [registrando, setRegistrando] = useState(false);', 'const [registrando, setRegistrando] = useState(false);\n  const [isLocked, setIsLocked] = useState(false);');

// Update loadEstudiantes to also check existing assistances
const loadEstudiantesReplacement = `
  const loadEstudiantes = async (cursoId, fecha) => {
    try {
      const response = await cursosApi.getEstudiantes(cursoId);
      setEstudiantes(response.data || []);
      
      const form = {};
      let locked = false;
      
      // Fetch existing assistances for this specific date and course
      const existingRes = await asistenciasApi.getAll({ curso_id: cursoId, fecha: fecha });
      const existingAsistencias = existingRes.data || [];
      
      if (existingAsistencias.length > 0) {
        locked = true;
        // Populate the form with existing data
        (response.data || []).forEach(est => {
          const found = existingAsistencias.find(a => a.estudiante_id === est.id);
          form[est.id] = { 
            tipo: found ? found.tipo : 'P', 
            observaciones: found ? found.observaciones || '' : '' 
          };
        });
      } else {
        // Empty form
        (response.data || []).forEach(est => {
          form[est.id] = { tipo: 'P', observaciones: '' };
        });
      }
      
      setAsistenciaForm(form);
      setIsLocked(locked);
    } catch (error) {
      toast.error('Error al cargar estudiantes');
    }
  };
`;

content = content.replace(/const loadEstudiantes = async \(cursoId\) => \{[\s\S]*?toast\.error\('Error al cargar estudiantes'\);\n    \}\n  \};/m, loadEstudiantesReplacement.trim());

// Update handleCursoSelect
content = content.replace('await loadEstudiantes(curso.id);', 'await loadEstudiantes(curso.id, selectedFecha);');

// Add handleFechaChange
const handleFechaChange = `
  const handleFechaChange = async (fecha) => {
    setSelectedFecha(fecha);
    if (selectedCurso) {
      await loadEstudiantes(selectedCurso.id, fecha);
    }
  };
`;
content = content.replace('const handleAsistenciaChange =', handleFechaChange + '\n  const handleAsistenciaChange =');

// Update the select and inputs in the Modal to be disabled when isLocked is true
content = content.replace('onChange={(e) => handleAsistenciaChange(estudiante.id, \'tipo\', e.target.value)}', 'onChange={(e) => handleAsistenciaChange(estudiante.id, \'tipo\', e.target.value)}\n                        disabled={isLocked}');
content = content.replace('onChange={(e) => handleAsistenciaChange(estudiante.id, \'observaciones\', e.target.value)}', 'onChange={(e) => handleAsistenciaChange(estudiante.id, \'observaciones\', e.target.value)}\n                        disabled={isLocked}');

// Update the Date input's onChange to use handleFechaChange
content = content.replace('onChange={(e) => setSelectedFecha(e.target.value)}', 'onChange={(e) => handleFechaChange(e.target.value)}');

// Hide or disable the save button when isLocked
content = content.replace('onClick={handleRegistrarAsistencia}\n            disabled={registrando}', 'onClick={handleRegistrarAsistencia}\n            disabled={registrando || isLocked}\n            style={{ display: isLocked ? "none" : "block" }}');

// Show a message if it's locked
content = content.replace('<div className="asistencia-fecha">', '{isLocked && <div style={{padding: "10px", background: "#fef3c7", color: "#92400e", borderRadius: "8px", marginBottom: "10px"}}>✅ La asistencia de esta fecha ya fue registrada y no puede modificarse.</div>}\n          <div className="asistencia-fecha">');


fs.writeFileSync('frontend/src/pages/Docente/Asistencias.jsx', content);
