/**
 * ============================================
 * CUOTAS LIST - Listado de cuotas
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { pensionesApi } from '../../../api';
import Button from '../../common/Button';
import toast from 'react-hot-toast';

const CuotasList = ({ pensionId, pensionData }) => {
  const [cuotas, setCuotas] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadCuotas = async () => {
    try {
      setLoading(true);
      const response = await pensionesApi.getCuotas(pensionId);
      setCuotas(response.data || []);
    } catch (error) {
      toast.error('Error al cargar cuotas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCuotas();
  }, [pensionId]);

  const handleGenerarCuotas = async () => {
    const numeroCuotas = prompt('Número de cuotas (1-12):', '10');
    if (!numeroCuotas) {return;}

    const num = parseInt(numeroCuotas);
    if (isNaN(num) || num < 1 || num > 12) {
      toast.error('Número de cuotas inválido. Debe ser entre 1 y 12');
      return;
    }

    try {
      await pensionesApi.generarCuotas(pensionId, { numero_cuotas: num });
      toast.success('Cuotas generadas exitosamente');
      loadCuotas();
    } catch (error) {
      toast.error('Error al generar cuotas');
    }
  };

  const formatMoney = (amount) => {
    return `S/. ${parseFloat(amount || 0).toFixed(2)}`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) {return '-';}
    return new Date(dateStr).toLocaleDateString('es-PE');
  };

  const getEstadoBadge = (estado) => {
    const badges = {
      'PENDIENTE': 'badge-warning',
      'PAGADA': 'badge-success',
      'PARCIAL': 'badge-info',
      'VENCIDA': 'badge-danger'
    };
    return badges[estado] || 'badge-secondary';
  };

  const isVencida = (fechaVencimiento, estado) => {
    if (estado === 'PAGADA') {return false;}
    const hoy = new Date();
    const vencimiento = new Date(fechaVencimiento);
    return vencimiento < hoy;
  };

  return (
    <div className="cuotas-container">
      <div className="cuotas-header">
        <div>
          <strong>Monto Total: {formatMoney(pensionData?.monto)}</strong>
          <span className="cuotas-count">{cuotas.length} cuotas</span>
        </div>
        <Button variant="primary" size="sm" onClick={handleGenerarCuotas}>
          🔄 Regenerar Cuotas
        </Button>
      </div>

      {loading ? (
        <div className="cuotas-loading">Cargando cuotas...</div>
      ) : cuotas.length === 0 ? (
        <div className="cuotas-empty">
          <p>No hay cuotas generadas</p>
          <Button variant="primary" onClick={handleGenerarCuotas}>
            Generar Cuotas
          </Button>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Cuota</th>
                <th>Vencimiento</th>
                <th>Monto</th>
                <th>Mora</th>
                <th>Pagado</th>
                <th>Saldo</th>
                <th>Estado</th>
                <th>Fecha Pago</th>
              </tr>
            </thead>
            <tbody>
              {cuotas.map((cuota, index) => (
                <tr key={cuota.id} className={isVencida(cuota.fecha_vencimiento, cuota.estado) ? 'row-vencida' : ''}>
                  <td>Cuota {cuota.numero_cuota}</td>
                  <td>
                    {formatDate(cuota.fecha_vencimiento_formateada || cuota.fecha_vencimiento)}
                    {cuota.dias_para_vencer !== undefined && cuota.estado !== 'PAGADA' && (
                      <small className="dias-vencer" style={{ 
                        color: cuota.dias_para_vencer < 0 ? 'var(--error)' : 'var(--success)'
                      }}>
                        {cuota.dias_para_vencer < 0 
                          ? `Vencida hace ${Math.abs(cuota.dias_para_vencer)} días` 
                          : `Vence en ${cuota.dias_para_vencer} días`}
                      </small>
                    )}
                  </td>
                  <td className="mono">{formatMoney(cuota.monto)}</td>
                  <td className="mono">{formatMoney(cuota.mora)}</td>
                  <td className="mono">{formatMoney(cuota.monto_pagado)}</td>
                  <td className="mono">{formatMoney(cuota.saldo_pendiente)}</td>
                  <td>
                    <span className={`badge ${getEstadoBadge(cuota.estado)}`}>
                      {cuota.estado}
                    </span>
                  </td>
                  <td>{formatDate(cuota.fecha_pago)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <style>{`
        .cuotas-container {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-4);
        }
        .cuotas-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-3) var(--spacing-4);
          background: var(--gray-50);
          border-radius: var(--radius-md);
          flex-wrap: wrap;
          gap: var(--spacing-3);
        }
        .cuotas-header strong {
          font-size: var(--text-base);
        }
        .cuotas-count {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          margin-left: var(--spacing-3);
          background: var(--gray-200);
          padding: 2px 10px;
          border-radius: var(--radius-full);
        }
        .cuotas-loading {
          text-align: center;
          padding: var(--spacing-8);
          color: var(--text-secondary);
        }
        .cuotas-empty {
          text-align: center;
          padding: var(--spacing-8);
          display: flex;
          flex-direction: column;
          gap: var(--spacing-4);
          align-items: center;
        }
        .cuotas-empty p {
          color: var(--text-secondary);
        }
        .table-container {
          overflow-x: auto;
          border-radius: var(--radius-lg);
          border: 1px solid var(--border-color);
          background: var(--bg-card);
        }
        .table {
          width: 100%;
          border-collapse: collapse;
          font-size: var(--text-sm);
        }
        .table thead {
          background: var(--gray-50);
        }
        .table thead th {
          padding: var(--spacing-3) var(--spacing-4);
          text-align: left;
          font-weight: var(--font-weight-semibold);
          color: var(--text-secondary);
          border-bottom: 2px solid var(--border-color);
          font-size: var(--text-xs);
          text-transform: uppercase;
          letter-spacing: 0.6px;
          position: sticky;
          top: 0;
          background: var(--gray-50);
          z-index: 1;
        }
        .table tbody tr {
          border-bottom: 1px solid var(--border-color);
          transition: all 0.3s ease;
        }
        .table tbody tr:last-child { border-bottom: none; }
        .table tbody tr:hover { background: var(--gray-50); }
        .table tbody td {
          padding: var(--spacing-3) var(--spacing-4);
          vertical-align: middle;
          color: var(--text-primary);
        }
        .table tbody td .mono {
          font-family: monospace;
          font-weight: var(--font-weight-medium);
        }
        .row-vencida {
          background: var(--error-light);
        }
        .row-vencida:hover {
          background: var(--error-light) !important;
        }
        .dias-vencer {
          display: block;
          font-size: var(--text-xs);
          margin-top: var(--spacing-1);
        }
        @media (max-width: 768px) {
          .table thead th,
          .table tbody td {
            padding: var(--spacing-2) var(--spacing-3);
            font-size: var(--text-xs);
          }
          .cuotas-header {
            flex-direction: column;
            align-items: stretch;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .table tbody tr {
            transition: none;
          }
        }
        @media (prefers-contrast: high) {
          .table thead {
            border-bottom: 3px solid var(--text-primary);
          }
          .row-vencida {
            border-left: 4px solid var(--error);
          }
        }
      `}</style>
    </div>
  );
};

export default CuotasList;