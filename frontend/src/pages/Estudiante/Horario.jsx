/**
 * ============================================
 * ESTUDIANTE HORARIO - Consulta de horario
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const EstudianteHorario = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [selectedView, setSelectedView] = useState('semana');
  const [horario, setHorario] = useState([]);
  
  const diasSemana = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
  const horas = ['08:00 - 09:00', '09:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00', '12:00 - 13:00', '13:00 - 14:00'];

  useEffect(() => {
    const loadHorario = async () => {
      try {
        setLoading(true);
        const horarioData = [
          { dia: 'Lunes', materias: ['Matemática', 'Comunicación', 'Ciencia', 'Historia', 'Arte', ''] },
          { dia: 'Martes', materias: ['Comunicación', 'Matemática', 'Arte', 'Ciencia', 'Educación Física', ''] },
          { dia: 'Miércoles', materias: ['Ciencia', 'Matemática', 'Comunicación', 'Inglés', 'Matemática', ''] },
          { dia: 'Jueves', materias: ['Matemática', 'Ciencia', 'Educación Física', 'Comunicación', 'Historia', ''] },
          { dia: 'Viernes', materias: ['Comunicación', 'Matemática', 'Inglés', 'Arte', 'Ciencia', ''] },
        ];
        setHorario(horarioData);
      } catch (error) {
        console.error('Error al cargar horario:', error);
        toast.error('Error al cargar horario');
      } finally {
        setLoading(false);
      }
    };
    loadHorario();
  }, [user]);

  const getColorForMateria = (materia) => {
    const colors = {
      'Matemática': { bg: 'rgba(16, 185, 129, 0.15)', text: 'var(--success)' },
      'Comunicación': { bg: 'rgba(99, 102, 241, 0.15)', text: 'var(--secondary-500)' },
      'Ciencia': { bg: 'rgba(52, 211, 153, 0.15)', text: 'var(--success)' },
      'Historia': { bg: 'rgba(251, 191, 36, 0.15)', text: 'var(--warning)' },
      'Arte': { bg: 'rgba(251, 113, 133, 0.15)', text: 'var(--error)' },
      'Inglés': { bg: 'rgba(56, 189, 248, 0.15)', text: 'var(--info)' },
      'Educación Física': { bg: 'rgba(167, 139, 250, 0.15)', text: 'var(--secondary-500)' },
    };
    return colors[materia] || { bg: 'rgba(148, 163, 184, 0.15)', text: 'var(--text-secondary)' };
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando horario..." />
      </div>
    );
  }

  return (
    <div className="estudiante-horario fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">📅 Mi Horario</h1>
          <p className="page-subtitle">Horario de clases del período actual</p>
        </div>
        <div className="page-actions">
          <div className="view-toggle">
            <Button 
              variant={selectedView === 'semana' ? 'primary' : 'secondary'} 
              size="sm"
              onClick={() => setSelectedView('semana')}
              aria-label="Ver horario semanal"
            >
              Semana
            </Button>
            <Button 
              variant={selectedView === 'dia' ? 'primary' : 'secondary'} 
              size="sm"
              onClick={() => setSelectedView('dia')}
              aria-label="Ver horario diario"
            >
              Día
            </Button>
          </div>
        </div>
      </div>

      <Card>
        <div className="horario-table-wrap">
          <table className="horario-table" role="table" aria-label="Horario de clases">
            <thead>
              <tr>
                <th scope="col">Hora</th>
                {diasSemana.map((dia, index) => (
                  <th key={index} scope="col">{dia}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {horas.map((hora, index) => (
                <tr key={index}>
                  <td className="hora-cell">{hora}</td>
                  {diasSemana.map((dia, diaIndex) => {
                    const diaData = horario.find(h => h.dia === dia);
                    const materia = diaData?.materias[index] || '';
                    const color = getColorForMateria(materia);
                    const isActive = materia !== '';
                    
                    return (
                      <td 
                        key={diaIndex} 
                        className={`materia-cell ${isActive ? 'active' : 'empty'}`}
                        style={isActive ? { 
                          background: color.bg,
                          color: color.text,
                          fontWeight: 600
                        } : {}}
                      >
                        {materia || '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="🎨 Leyenda de Colores" className="leyenda-card">
        <div className="leyenda-grid">
          {Object.entries(getColorForMateria('')).map(([key, value]) => {
            if (key === '') {return null;}
            return (
              <div key={key} className="leyenda-item">
                <div className="leyenda-color" style={{ 
                  background: value.bg,
                  border: `1px solid ${value.text}`
                }} />
                <span>{key}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <style>{`
        .fade-in {
          animation: fadeIn 0.4s ease;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .fade-in {
            animation: none;
          }
        }
        .estudiante-horario {
          padding: var(--spacing-6);
        }
        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: var(--spacing-6);
          flex-wrap: wrap;
          gap: var(--spacing-4);
        }
        .page-title {
          font-size: var(--text-2xl);
          font-weight: var(--font-weight-bold);
          color: var(--text-primary);
          margin: 0;
        }
        .page-subtitle {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          margin: var(--spacing-1) 0 0;
        }
        .page-actions {
          display: flex;
          gap: var(--spacing-3);
          align-items: center;
          flex-wrap: wrap;
        }
        .view-toggle {
          display: flex;
          gap: var(--spacing-1);
          background: var(--gray-100);
          padding: var(--spacing-1);
          border-radius: var(--radius-md);
        }
        .horario-table-wrap {
          overflow-x: auto;
        }
        .horario-table {
          width: 100%;
          border-collapse: collapse;
          font-size: var(--text-sm);
          min-width: 700px;
        }
        .horario-table th {
          padding: var(--spacing-3) var(--spacing-4);
          border: 1px solid var(--border-color);
          background: var(--gray-50);
          text-align: center;
          font-weight: var(--font-weight-semibold);
          color: var(--text-secondary);
          font-size: var(--text-xs);
          text-transform: uppercase;
          letter-spacing: 0.6px;
        }
        .horario-table td {
          padding: var(--spacing-2) var(--spacing-3);
          border: 1px solid var(--border-color);
          text-align: center;
          min-height: 50px;
          vertical-align: middle;
          transition: all 0.3s ease;
        }
        .horario-table td:hover {
          transform: scale(1.02);
        }
        @media (prefers-reduced-motion: reduce) {
          .horario-table td {
            transition: none;
          }
          .horario-table td:hover {
            transform: none;
          }
        }
        .hora-cell {
          font-weight: var(--font-weight-semibold);
          color: var(--text-secondary);
          background: var(--gray-50);
          font-size: var(--text-xs);
          white-space: nowrap;
        }
        .materia-cell {
          font-size: var(--text-sm);
        }
        .materia-cell.active {
          border-radius: var(--radius-sm);
        }
        .materia-cell.empty {
          color: var(--text-secondary);
          opacity: 0.4;
        }
        .leyenda-card {
          margin-top: var(--spacing-4);
        }
        .leyenda-grid {
          display: flex;
          flex-wrap: wrap;
          gap: var(--spacing-3);
        }
        .leyenda-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-2);
          font-size: var(--text-sm);
          color: var(--text-secondary);
        }
        .leyenda-color {
          width: 16px;
          height: 16px;
          border-radius: var(--radius-sm);
          flex-shrink: 0;
        }
        @media (max-width: 768px) {
          .estudiante-horario {
            padding: var(--spacing-4);
          }
          .page-header {
            flex-direction: column;
            align-items: stretch;
          }
          .view-toggle {
            align-self: flex-start;
          }
          .horario-table {
            font-size: var(--text-xs);
            min-width: 600px;
          }
          .horario-table th,
          .horario-table td {
            padding: var(--spacing-2);
          }
        }
        @media (max-width: 480px) {
          .horario-table {
            font-size: var(--text-xs);
            min-width: 500px;
          }
          .horario-table th,
          .horario-table td {
            padding: var(--spacing-1) var(--spacing-2);
          }
        }
        @media (prefers-contrast: high) {
          .horario-table th {
            border: 2px solid var(--text-primary);
          }
          .horario-table td {
            border: 1px solid var(--text-secondary);
          }
          .materia-cell.active {
            border: 2px solid var(--text-primary);
          }
        }
      `}</style>
    </div>
  );
};

export default EstudianteHorario;