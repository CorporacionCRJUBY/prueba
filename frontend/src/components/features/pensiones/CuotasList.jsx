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

    </div>
  );
};

export default CuotasList;