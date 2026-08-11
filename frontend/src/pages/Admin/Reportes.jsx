/**
 * ============================================
 * ADMIN REPORTES - Reportes financieros y de asistencia
 * ============================================
 * Genera reportes financieros y de historial de asistencia
 * (total para todos los estudiantes o por grupos/secciones).
 * Opciones para generar, previsualizar antes de descargar
 * y exportar como PDF. Solo Admin y Superadmin.
 * ============================================
 */

import React, { useState, useCallback, useRef } from 'react';
import { reportesApi, sucursalesApi } from '../../api';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import { useI18n } from '../../i18n/I18nContext';
import toast from 'react-hot-toast';

const AdminReportes = () => {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState('financiero');
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [sucursales, setSucursales] = useState([]);
  const [filters, setFilters] = useState({
    sucursal_id: '',
    fecha_inicio: '',
    fecha_fin: '',
    grado_id: '',
  });
  const [planillaFilters, setPlanillaFilters] = useState({
    mes: new Date().getMonth() + 1,
    anio: new Date().getFullYear(),
    sucursal_id: '',
    grado_id: '',
  });
  const previewRef = useRef(null);

  // Load sucursales on mount
  React.useEffect(() => {
    sucursalesApi.getAll().then((res) => setSucursales(res.data || [])).catch(() => {});
  }, []);

  const handleGenerate = useCallback(async () => {
    try {
      setLoading(true);
      setReportData(null);
      let response;
      if (activeTab === 'financiero') {
        response = await reportesApi.getFinanciero(filters);
      } else if (activeTab === 'asistencia') {
        response = await reportesApi.getAsistencia(filters);
      } else if (activeTab === 'planilla') {
        response = await reportesApi.getPlanilla(planillaFilters);
      }
      setReportData(response.data);
      toast.success('Reporte generado exitosamente');
    } catch (error) {
      toast.error('Error al generar reporte');
    } finally {
      setLoading(false);
    }
  }, [activeTab, filters, planillaFilters]);

  const handleDownloadPDF = useCallback(() => {
    if (!previewRef.current) return;
    // Use browser's print to PDF functionality
    const printContent = previewRef.current.innerHTML;
    const win = window.open('', '_blank');
    win.document.write(`
      <html>
        <head>
          <title>Reporte - New Direction Academy</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 20px; color: #333; }
            h1, h2, h3 { color: #5d3396; }
            table { width: 100%; border-collapse: collapse; margin: 15px 0; font-size: 12px; }
            th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
            th { background: #f5f0fb; font-weight: 600; }
            .summary-card { background: #f5f0fb; border-radius: 8px; padding: 15px; margin: 10px 0; }
            .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
            .summary-item { text-align: center; }
            .summary-item .value { font-size: 24px; font-weight: 700; color: #5d3396; }
            .summary-item .label { font-size: 11px; color: #666; text-transform: uppercase; }
            .weekend { background: #f0e0ff; }
            .header-bar { background: linear-gradient(135deg, #7341bb, #b380ff); color: white; padding: 15px 20px; border-radius: 8px; margin-bottom: 20px; }
            .header-bar h1 { color: white; margin: 0; }
            @media print { body { padding: 0; } .no-print { display: none; } }
          </style>
        </head>
        <body>
          <div class="header-bar">
            <h1>NEW DIRECTION ACADEMY</h1>
            <p style="margin: 5px 0 0 0;">${activeTab === 'financiero' ? 'Reporte Financiero' : activeTab === 'asistencia' ? 'Reporte de Asistencia' : 'Planilla de Asistencia'}</p>
          </div>
          ${printContent}
        </body>
      </html>
    `);
    win.document.close();
    setTimeout(() => {
      win.print();
    }, 500);
  }, [activeTab]);

  const formatCurrency = (v) => `S/. ${Number(v || 0).toFixed(2)}`;

  const renderFinanciero = () => {
    if (!reportData) return null;
    const { resumen, por_estudiante, por_sucursal } = reportData;
    return (
      <div>
        <h3>📊 Resumen General</h3>
        <div className="summary-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 'var(--spacing-3)', margin: 'var(--spacing-3) 0' }}>
          <div className="summary-card" style={{ background: 'var(--primary-50)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-3)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.8em', fontWeight: 700, color: 'var(--primary-600)' }}>{formatCurrency(resumen.monto_pensiones)}</div>
            <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}>Total Pensiones</div>
          </div>
          <div className="summary-card" style={{ background: 'var(--success-light)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-3)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.8em', fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(resumen.monto_pagado)}</div>
            <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}>Total Pagado</div>
          </div>
          <div className="summary-card" style={{ background: 'var(--warning-light)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-3)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.8em', fontWeight: 700, color: 'var(--warning)' }}>{formatCurrency(resumen.saldo_pendiente)}</div>
            <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}>Saldo Pendiente</div>
          </div>
        </div>

        {por_sucursal && por_sucursal.length > 0 && (
          <div style={{ marginTop: 'var(--spacing-4)' }}>
            <h3>🏢 Por Sucursal</h3>
            <div className="table-container" style={{ marginTop: 'var(--spacing-2)' }}>
              <table className="table">
                <thead>
                  <tr><th>Sucursal</th><th>Estudiantes</th><th>Pensiones</th><th>Pagado</th><th>Saldo</th></tr>
                </thead>
                <tbody>
                  {por_sucursal.map((s) => (
                    <tr key={s.id}>
                      <td>{s.nombre} ({s.zona})</td>
                      <td>{s.estudiantes}</td>
                      <td>{formatCurrency(s.pension_total)}</td>
                      <td>{formatCurrency(s.pagado_total)}</td>
                      <td style={{ color: 'var(--warning)' }}>{formatCurrency(s.pension_total - s.pagado_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div style={{ marginTop: 'var(--spacing-4)' }}>
          <h3>👤 Por Estudiante</h3>
          <div className="table-container" style={{ marginTop: 'var(--spacing-2)' }}>
            <table className="table">
              <thead>
                <tr><th>Código</th><th>Nombre</th><th>Grado</th><th>Pensión</th><th>Pagado</th><th>Saldo</th></tr>
              </thead>
              <tbody>
                {por_estudiante.map((e) => (
                  <tr key={e.id}>
                    <td>{e.codigo}</td>
                    <td>{e.nombre}</td>
                    <td>{e.grado || '—'}</td>
                    <td>{formatCurrency(e.pension_total)}</td>
                    <td>{formatCurrency(e.pagado_total)}</td>
                    <td style={{ color: 'var(--warning)' }}>{formatCurrency(e.pension_total - e.pagado_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderAsistencia = () => {
    if (!reportData) return null;
    const { resumen, por_estudiante, por_grado } = reportData;
    return (
      <div>
        <h3>📊 Resumen de Asistencia</h3>
        <div className="summary-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 'var(--spacing-3)', margin: 'var(--spacing-3) 0' }}>
          <div className="summary-card" style={{ background: 'var(--primary-50)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-3)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.8em', fontWeight: 700, color: 'var(--primary-600)' }}>{resumen.total_registros || 0}</div>
            <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}>Total Registros</div>
          </div>
          <div className="summary-card" style={{ background: 'var(--success-light)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-3)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.8em', fontWeight: 700, color: 'var(--success)' }}>{resumen.presentes || 0}</div>
            <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}>Presentes (P)</div>
          </div>
          <div className="summary-card" style={{ background: 'var(--danger-light, #fee)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-3)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.8em', fontWeight: 700, color: 'var(--danger)' }}>{resumen.ausentes || 0}</div>
            <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}>Ausentes (FI)</div>
          </div>
          <div className="summary-card" style={{ background: 'var(--warning-light)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-3)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.8em', fontWeight: 700, color: 'var(--warning)' }}>{resumen.tardanzas || 0}</div>
            <div style={{ fontSize: '0.85em', color: 'var(--text-secondary)' }}>Tardías (T)</div>
          </div>
        </div>

        {por_grado && por_grado.length > 0 && (
          <div style={{ marginTop: 'var(--spacing-4)' }}>
            <h3>📚 Por Grado/Sección</h3>
            <div className="table-container" style={{ marginTop: 'var(--spacing-2)' }}>
              <table className="table">
                <thead><tr><th>Grado</th><th>Total</th><th>Presentes</th><th>Ausentes</th><th>% Asistencia</th></tr></thead>
                <tbody>
                  {por_grado.map((g) => (
                    <tr key={g.id}>
                      <td>{g.nombre}</td>
                      <td>{g.total}</td>
                      <td>{g.presentes}</td>
                      <td>{g.ausentes}</td>
                      <td>{g.total > 0 ? ((g.presentes / g.total) * 100).toFixed(1) : 0}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div style={{ marginTop: 'var(--spacing-4)' }}>
          <h3>👤 Por Estudiante</h3>
          <div className="table-container" style={{ marginTop: 'var(--spacing-2)' }}>
            <table className="table">
              <thead><tr><th>Código</th><th>Nombre</th><th>Grado</th><th>Total</th><th>P</th><th>A</th><th>T</th><th>%</th></tr></thead>
              <tbody>
                {por_estudiante.map((e) => (
                  <tr key={e.id}>
                    <td>{e.codigo}</td>
                    <td>{e.nombre}</td>
                    <td>{e.grado || '—'}</td>
                    <td>{e.total}</td>
                    <td>{e.presentes}</td>
                    <td>{e.ausentes}</td>
                    <td>{e.tardanzas}</td>
                    <td>{e.total > 0 ? ((e.presentes / e.total) * 100).toFixed(1) : 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderPlanilla = () => {
    if (!reportData) return null;
    const { estudiantes, dias, dias_en_mes, mes_nombre, anio, escuela } = reportData;
    return (
      <div>
        <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-4)' }}>
          <h2 style={{ color: 'var(--primary-700)', margin: 0 }}>{escuela?.nombre}</h2>
          <p style={{ margin: '4px 0' }}><strong>Planilla de Asistencia — {mes_nombre} {anio}</strong></p>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="table planilla-table" style={{ fontSize: '0.75em', minWidth: `${dias_en_mes * 28 + 250}px` }}>
            <thead>
              <tr>
                <th style={{ position: 'sticky', left: 0, background: 'var(--surface)', minWidth: '120px' }}>Apellidos</th>
                <th style={{ position: 'sticky', left: '120px', background: 'var(--surface)', minWidth: '100px' }}>Nombres</th>
                <th style={{ minWidth: '60px' }}>Grado</th>
                {dias.map((d) => (
                  <th key={d.day} style={{ background: d.isWeekend ? 'var(--secondary-100)' : 'var(--surface)', textAlign: 'center', minWidth: '24px' }}>
                    {d.day}
                  </th>
                ))}
                <th style={{ background: 'var(--primary-100)' }}>P</th>
                <th style={{ background: 'var(--danger-light, #fee)' }}>FI</th>
                <th style={{ background: 'var(--warning-light)' }}>T</th>
                <th style={{ background: 'var(--primary-100)' }}>FJ</th>
              </tr>
            </thead>
            <tbody>
              {estudiantes.map((est) => (
                <tr key={est.id}>
                  <td style={{ position: 'sticky', left: 0, background: 'var(--surface)', fontWeight: 600 }}>{est.apellidos}</td>
                  <td style={{ position: 'sticky', left: '120px', background: 'var(--surface)' }}>{est.nombres}</td>
                  <td>{est.grado}</td>
                  {est.dias.map((tipo, idx) => (
                    <td key={idx} style={{ textAlign: 'center', background: dias[idx].isWeekend ? 'var(--secondary-50)' : undefined, color: tipo === 'X' ? 'var(--text-muted)' : tipo === 'P' ? 'var(--success)' : tipo === 'FI' ? 'var(--danger)' : tipo === 'T' ? 'var(--warning)' : tipo === 'FJ' ? 'var(--primary-600)' : 'inherit' }}>
                      {tipo || ''}
                    </td>
                  ))}
                  <td style={{ textAlign: 'center', fontWeight: 600, color: 'var(--success)' }}>{est.totales.presente}</td>
                  <td style={{ textAlign: 'center', fontWeight: 600, color: 'var(--danger)' }}>{est.totales.ausente}</td>
                  <td style={{ textAlign: 'center', fontWeight: 600, color: 'var(--warning)' }}>{est.totales.tardanza}</td>
                  <td style={{ textAlign: 'center', fontWeight: 600, color: 'var(--primary-600)' }}>{est.totales.justificada}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 'var(--spacing-3)', fontSize: '0.85em', color: 'var(--text-secondary)' }}>
          <strong>Códigos:</strong> P = Presente | FI = Falta Injustificada | FJ = Falta Justificada | T = Tardía | X = Fin de Semana
        </div>
      </div>
    );
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('reportes.title')}</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 'var(--spacing-1)' }}>
            Reportes financieros y de asistencia — previsualice antes de exportar como PDF
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-4)' }}>
        <Button variant={activeTab === 'financiero' ? 'primary' : 'secondary'} size="sm" onClick={() => { setActiveTab('financiero'); setReportData(null); }}>
          💰 {t('reportes.financial')}
        </Button>
        <Button variant={activeTab === 'asistencia' ? 'primary' : 'secondary'} size="sm" onClick={() => { setActiveTab('asistencia'); setReportData(null); }}>
          ✅ {t('reportes.attendance')}
        </Button>
        <Button variant={activeTab === 'planilla' ? 'primary' : 'secondary'} size="sm" onClick={() => { setActiveTab('planilla'); setReportData(null); }}>
          📋 {t('asistencias.planilla')}
        </Button>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: 'var(--spacing-4)', marginBottom: 'var(--spacing-4)' }}>
        {activeTab !== 'planilla' ? (
          <div style={{ display: 'flex', gap: 'var(--spacing-3)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: '1 1 180px' }}>
              <label className="form-label">Sucursal</label>
              <select className="form-input" value={filters.sucursal_id} onChange={(e) => setFilters({ ...filters, sucursal_id: e.target.value })}>
                <option value="">Todas</option>
                {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre} — {s.zona}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ flex: '1 1 150px' }}>
              <label className="form-label">Fecha Inicio</label>
              <input type="date" className="form-input" value={filters.fecha_inicio} onChange={(e) => setFilters({ ...filters, fecha_inicio: e.target.value })} />
            </div>
            <div className="form-group" style={{ flex: '1 1 150px' }}>
              <label className="form-label">Fecha Fin</label>
              <input type="date" className="form-input" value={filters.fecha_fin} onChange={(e) => setFilters({ ...filters, fecha_fin: e.target.value })} />
            </div>
            <Button variant="primary" onClick={handleGenerate} disabled={loading}>
              {loading ? 'Generando...' : t('reportes.generate')}
            </Button>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 'var(--spacing-3)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: '1 1 120px' }}>
              <label className="form-label">Mes</label>
              <select className="form-input" value={planillaFilters.mes} onChange={(e) => setPlanillaFilters({ ...planillaFilters, mes: parseInt(e.target.value) })}>
                {['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'].map((m, i) => (
                  <option key={i} value={i + 1}>{m}</option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ flex: '1 1 100px' }}>
              <label className="form-label">Año</label>
              <input type="number" className="form-input" value={planillaFilters.anio} onChange={(e) => setPlanillaFilters({ ...planillaFilters, anio: parseInt(e.target.value) })} />
            </div>
            <div className="form-group" style={{ flex: '1 1 180px' }}>
              <label className="form-label">Sucursal</label>
              <select className="form-input" value={planillaFilters.sucursal_id} onChange={(e) => setPlanillaFilters({ ...planillaFilters, sucursal_id: e.target.value })}>
                <option value="">Todas</option>
                {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre} — {s.zona}</option>)}
              </select>
            </div>
            <Button variant="primary" onClick={handleGenerate} disabled={loading}>
              {loading ? 'Generando...' : t('reportes.generate')}
            </Button>
          </div>
        )}
      </div>

      {loading && <Spinner label="Generando reporte..." />}

      {/* Preview + Download */}
      {reportData && !loading && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--spacing-3)' }}>
            <Button variant="primary" onClick={handleDownloadPDF}>
              📥 Descargar PDF
            </Button>
          </div>
          <div className="card" style={{ padding: 'var(--spacing-4)' }} ref={previewRef}>
            {activeTab === 'financiero' && renderFinanciero()}
            {activeTab === 'asistencia' && renderAsistencia()}
            {activeTab === 'planilla' && renderPlanilla()}
          </div>
        </>
      )}
    </div>
  );
};

export default AdminReportes;
