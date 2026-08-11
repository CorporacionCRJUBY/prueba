/**
 * ============================================
 * ADMIN BUSCADOR DE TUTORES
 * ============================================
 * Buscador de tutores/guardianes con consulta directa
 * por cédula. Genera tarjeta QR virtual del estudiante
 * sin necesidad de ingresar al expediente.
 * ============================================
 */

import React, { useState, useCallback } from 'react';
import { tutoresApi } from '../../api';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import { useI18n } from '../../i18n/I18nContext';
import toast from 'react-hot-toast';

// Lightweight QR code generator (text → SVG matrix)
// Uses a simple QR code rendering via public API fallback or inline canvas
const QRCodeDisplay = ({ value, size = 180 }) => {
  const [qrUrl, setQrUrl] = useState('');
  React.useEffect(() => {
    if (value) {
      // Use qrserver.com API for QR generation
      const encoded = encodeURIComponent(value);
      setQrUrl(`https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encoded}&color=5d3396&bgcolor=f5f0fb`);
    }
  }, [value, size]);
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--spacing-3)' }}>
      {qrUrl ? (
        <img src={qrUrl} alt="QR Code" width={size} height={size} style={{ borderRadius: 'var(--radius-md)' }} />
      ) : (
        <div style={{ width: size, height: size, background: 'var(--surface-hover)', borderRadius: 'var(--radius-md)' }} />
      )}
    </div>
  );
};

const StudentQRCard = ({ student }) => {
  const payload = student.qr_payload || JSON.stringify({
    type: 'NDA_STUDENT_CARD',
    id: student.estudiante_id,
    codigo: student.codigo,
    cedula: student.numero_documento,
    nombre: `${student.apellidos} ${student.nombres}`,
    grado: student.grado,
    sucursal: student.sucursal,
  });

  return (
    <div className="qr-card" style={{
      background: 'linear-gradient(135deg, var(--primary-600), var(--secondary-600))',
      borderRadius: 'var(--radius-lg)',
      padding: 'var(--spacing-4)',
      color: 'white',
      maxWidth: '320px',
      margin: '0 auto',
      boxShadow: 'var(--shadow-lg)',
    }}>
      <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-2)' }}>
        <div style={{ fontSize: '0.8em', opacity: 0.9, textTransform: 'uppercase', letterSpacing: '1px' }}>
          NEW DIRECTION ACADEMY
        </div>
        <div style={{ fontSize: '0.7em', opacity: 0.7 }}>Tarjeta de Estudiante</div>
      </div>
      <div style={{
        background: 'white',
        borderRadius: 'var(--radius-md)',
        padding: 'var(--spacing-3)',
        color: 'var(--text-primary)',
      }}>
        <QRCodeDisplay value={payload} size={160} />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: '1.1em', color: 'var(--primary-700)' }}>
            {student.apellidos} {student.nombres}
          </div>
          <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Código: <strong>{student.codigo}</strong>
          </div>
          <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}>
            Cédula: <strong>{student.numero_documento || 'N/A'}</strong>
          </div>
          <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}>
            Grado: <strong>{student.grado || 'N/A'}</strong>
          </div>
          {student.sucursal && (
            <div style={{ fontSize: '0.8em', color: 'var(--secondary-600)', marginTop: '4px' }}>
              📍 {student.sucursal}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AdminBuscadorTutores = () => {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [cedulaQuery, setCedulaQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [tutorData, setTutorData] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [mode, setMode] = useState('cedula'); // 'cedula' or 'search'

  const handleCedulaSearch = useCallback(async () => {
    if (!cedulaQuery || cedulaQuery.trim().length < 3) {
      toast.error('Ingrese al menos 3 caracteres de la cédula');
      return;
    }
    try {
      setLoading(true);
      setHasSearched(true);
      const response = await tutoresApi.getByCedula(cedulaQuery.trim());
      setTutorData(response.data);
      setSearchResults([]);
    } catch (error) {
      if (error.response?.status === 404) {
        setTutorData(null);
        toast.error('No se encontró ningún tutor con esa cédula');
      } else {
        toast.error('Error al buscar tutor');
      }
    } finally {
      setLoading(false);
    }
  }, [cedulaQuery]);

  const handleGeneralSearch = useCallback(async () => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      toast.error('Ingrese al menos 2 caracteres');
      return;
    }
    try {
      setLoading(true);
      setHasSearched(true);
      const response = await tutoresApi.search(searchQuery.trim());
      setSearchResults(response.data || []);
      setTutorData(null);
    } catch (error) {
      toast.error('Error al buscar tutores');
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  const handleSelectTutor = async (documento) => {
    setCedulaQuery(documento);
    setMode('cedula');
    try {
      setLoading(true);
      const response = await tutoresApi.getByCedula(documento);
      setTutorData(response.data);
      setSearchResults([]);
    } catch (error) {
      toast.error('Error al cargar datos del tutor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('nav.buscadorTutores')}</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--spacing-1)' }}>
            Búsqueda directa de tutores por cédula — genera tarjeta QR del estudiante
          </p>
        </div>
      </div>

      {/* Mode switcher */}
      <div style={{ display: 'flex', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-4)' }}>
        <Button
          variant={mode === 'cedula' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setMode('cedula')}
        >
          🔍 Buscar por Cédula
        </Button>
        <Button
          variant={mode === 'search' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setMode('search')}
        >
          📋 Búsqueda General
        </Button>
      </div>

      {/* Cedula search */}
      {mode === 'cedula' && (
        <div className="card" style={{ padding: 'var(--spacing-4)', marginBottom: 'var(--spacing-4)' }}>
          <div style={{ display: 'flex', gap: 'var(--spacing-3)', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Número de Cédula del Tutor/Guardian</label>
              <input
                type="text"
                className="form-input"
                value={cedulaQuery}
                onChange={(e) => setCedulaQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCedulaSearch()}
                placeholder="Ej: 1234567890"
                autoFocus
              />
            </div>
            <Button variant="primary" onClick={handleCedulaSearch} disabled={loading}>
              {loading ? 'Buscando...' : '🔍 Buscar'}
            </Button>
          </div>
        </div>
      )}

      {/* General search */}
      {mode === 'search' && (
        <div className="card" style={{ padding: 'var(--spacing-4)', marginBottom: 'var(--spacing-4)' }}>
          <div style={{ display: 'flex', gap: 'var(--spacing-3)', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Buscar por nombre, documento, teléfono o email</label>
              <input
                type="text"
                className="form-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGeneralSearch()}
                placeholder="Ej: María, 12345678, 5555-1234"
                autoFocus
              />
            </div>
            <Button variant="primary" onClick={handleGeneralSearch} disabled={loading}>
              {loading ? 'Buscando...' : '🔍 Buscar'}
            </Button>
          </div>

          {/* Search results */}
          {hasSearched && searchResults.length > 0 && (
            <div className="table-container" style={{ marginTop: 'var(--spacing-3)' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Tutor</th>
                    <th>Documento</th>
                    <th>Parentesco</th>
                    <th>Teléfono</th>
                    <th>Estudiantes</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {searchResults.map((tutor, idx) => (
                    <tr key={idx}>
                      <td>{tutor.encargado_nombre} {tutor.encargado_apellidos}</td>
                      <td><strong>{tutor.encargado_documento_numero}</strong></td>
                      <td>{tutor.encargado_parentesco || '—'}</td>
                      <td>{tutor.encargado_telefono || '—'}</td>
                      <td>{tutor.estudiantes_count || 1}</td>
                      <td>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleSelectTutor(tutor.encargado_documento_numero)}
                        >
                          Ver QR
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {hasSearched && searchResults.length === 0 && !loading && (
            <div style={{ textAlign: 'center', padding: 'var(--spacing-4)', color: 'var(--text-muted)' }}>
              No se encontraron tutores con ese criterio
            </div>
          )}
        </div>
      )}

      {/* Loading */}
      {loading && <Spinner label="Buscando..." />}

      {/* Tutor result with QR cards */}
      {tutorData && !loading && (
        <div className="tutor-result" style={{ marginTop: 'var(--spacing-4)' }}>
          {/* Tutor info */}
          <div className="card" style={{ padding: 'var(--spacing-4)', marginBottom: 'var(--spacing-4)' }}>
            <h2 style={{ marginBottom: 'var(--spacing-3)', color: 'var(--primary-700)' }}>
              👤 Información del Tutor
            </h2>
            <div className="info-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 'var(--spacing-3)' }}>
              <div><strong>Nombre:</strong> {tutorData.tutor.nombre} {tutorData.tutor.apellidos}</div>
              <div><strong>Parentesco:</strong> {tutorData.tutor.parentesco || '—'}</div>
              <div><strong>Documento:</strong> {tutorData.tutor.documento_tipo} {tutorData.tutor.documento_numero}</div>
              <div><strong>Teléfono:</strong> {tutorData.tutor.telefono || '—'}</div>
              <div><strong>Email:</strong> {tutorData.tutor.email || '—'}</div>
            </div>
          </div>

          {/* QR Cards */}
          <div className="card" style={{ padding: 'var(--spacing-4)' }}>
            <h2 style={{ marginBottom: 'var(--spacing-3)', color: 'var(--primary-700)' }}>
              🎫 Tarjetas QR de Estudiantes ({tutorData.estudiantes.length})
            </h2>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: 'var(--spacing-4)',
            }}>
              {tutorData.estudiantes.map((student) => (
                <StudentQRCard key={student.estudiante_id} student={student} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {hasSearched && !tutorData && !loading && mode === 'cedula' && (
        <div className="card" style={{ padding: 'var(--spacing-6)', textAlign: 'center' }}>
          <div style={{ fontSize: '3em', marginBottom: 'var(--spacing-2)' }}>🔍</div>
          <p style={{ color: 'var(--text-muted)' }}>No se encontró ningún tutor con esa cédula</p>
        </div>
      )}
    </div>
  );
};

export default AdminBuscadorTutores;
