/**
 * ============================================
 * PADRES PAGOS - Consulta de pagos
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import KpiCard from '../../components/features/dashboard/KpiCard';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const PadresPagos = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [pagos, setPagos] = useState([]);
  const [stats, setStats] = useState({
    totalPagado: 0,
    totalPendiente: 0,
    cuotasPagadas: 0,
    cuotasPendientes: 0,
    vencidas: 0
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const childrenData = [
          { id: 1, nombres: 'Juan Carlos', apellidos: 'Pérez Gómez' },
          { id: 2, nombres: 'María Fernanda', apellidos: 'Pérez Gómez' },
        ];
        setChildren(childrenData);
        setSelectedChild(childrenData[0]);

        const pagosData = [
          { fecha: '2025-03-01', concepto: 'Pensión - Cuota 1', monto: 50.00, estado: 'Pagado', medio: 'Efectivo' },
          { fecha: '2025-04-01', concepto: 'Pensión - Cuota 2', monto: 50.00, estado: 'Pagado', medio: 'Transferencia' },
          { fecha: '2025-05-01', concepto: 'Pensión - Cuota 3', monto: 50.00, estado: 'Pendiente', medio: '-' },
          { fecha: '2025-06-01', concepto: 'Pensión - Cuota 4', monto: 50.00, estado: 'Pendiente', medio: '-' },
          { fecha: '2025-04-15', concepto: 'Materiales Educativos', monto: 30.00, estado: 'Pagado', medio: 'Efectivo' },
        ];
        setPagos(pagosData);

        const pagados = pagosData.filter(p => p.estado === 'Pagado');
        const pendientes = pagosData.filter(p => p.estado === 'Pendiente');
        const vencidas = pendientes.filter(p => new Date(p.fecha) < new Date());

        setStats({
          totalPagado: pagados.reduce((acc, p) => acc + p.monto, 0),
          totalPendiente: pendientes.reduce((acc, p) => acc + p.monto, 0),
          cuotasPagadas: pagados.length,
          cuotasPendientes: pendientes.length,
          vencidas: vencidas.length
        });
      } catch (error) {
        console.error('Error al cargar pagos:', error);
        toast.error('Error al cargar pagos');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user]);

  const handlePagar = (pago) => {
    toast.success(`Procesando pago de ${pago.concepto}...`);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando pagos..." />
      </div>
    );
  }

  return (
    <div className="padres-pagos fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">💰 Pagos</h1>
          <p className="page-subtitle">Historial de pagos de pensiones y servicios</p>
        </div>
      </div>

      <div className="child-selector">
        {children.map((child) => (
          <button
            key={child.id}
            className={`child-btn ${selectedChild?.id === child.id ? 'active' : ''}`}
            onClick={() => setSelectedChild(child)}
            aria-label={`Seleccionar ${child.nombres} ${child.apellidos}`}
          >
            {child.nombres} {child.apellidos}
          </button>
        ))}
      </div>

      {selectedChild && (
        <>
          <div className="dashboard-stats">
            <KpiCard
              title="Total Pagado"
              value={`S/. ${stats.totalPagado.toFixed(2)}`}
              icon="✅"
              color="green"
            />
            <KpiCard
              title="Pendiente"
              value={`S/. ${stats.totalPendiente.toFixed(2)}`}
              icon="⏰"
              color="orange"
            />
            <KpiCard
              title="Cuotas Pagadas"
              value={stats.cuotasPagadas}
              icon="📊"
              color="blue"
            />
            <KpiCard
              title="Vencidas"
              value={stats.vencidas}
              icon="⚠️"
              color="red"
            />
          </div>

          <Card title="📋 Historial de Pagos">
            {pagos.length === 0 ? (
              <p className="empty-message">No hay pagos registrados</p>
            ) : (
              <div className="pagos-list">
                <div className="pagos-header">
                  <span>Fecha</span>
                  <span>Concepto</span>
                  <span>Monto</span>
                  <span>Estado</span>
                  <span>Acción</span>
                </div>
                {pagos.map((pago, index) => (
                  <div key={index} className="pago-item">
                    <span className="pago-fecha">{pago.fecha}</span>
                    <span className="pago-concepto">{pago.concepto}</span>
                    <span className="pago-monto">S/. {pago.monto.toFixed(2)}</span>
                    <span className="pago-estado">
                      <span className={`badge ${pago.estado === 'Pagado' ? 'badge-success' : 'badge-warning'}`}>
                        {pago.estado}
                      </span>
                      {pago.estado === 'Pagado' && pago.medio !== '-' && (
                        <span className="pago-medio">{pago.medio}</span>
                      )}
                    </span>
                    <span className="pago-accion">
                      {pago.estado === 'Pendiente' && (
                        <Button 
                          variant="primary" 
                          size="sm"
                          onClick={() => handlePagar(pago)}
                          aria-label={`Pagar ${pago.concepto}`}
                        >
                          Pagar
                        </Button>
                      )}
                      {pago.estado === 'Pagado' && (
                        <span className="pago-icon" aria-label="Pagado">✅</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {stats.totalPendiente > 0 && (
            <Card title="⚠️ Resumen de Deuda" className="deuda-card">
              <div className="deuda-warning">
                <div className="deuda-info">
                  <div className="deuda-total">
                    Tienes un total de S/. {stats.totalPendiente.toFixed(2)} pendiente de pago
                  </div>
                  <div className="deuda-detalle">
                    {stats.vencidas} cuotas vencidas. Te recomendamos regularizar tu situación.
                  </div>
                </div>
                <Button variant="warning">
                  📋 Ver plan de pagos
                </Button>
              </div>
            </Card>
          )}

          <Card title="💳 Métodos de Pago" className="metodos-card">
            <div className="metodos-grid">
              <div className="metodo-item">
                <div className="metodo-icon">🏦</div>
                <div className="metodo-label">Transferencia</div>
              </div>
              <div className="metodo-item">
                <div className="metodo-icon">💳</div>
                <div className="metodo-label">Tarjeta</div>
              </div>
              <div className="metodo-item">
                <div className="metodo-icon">📱</div>
                <div className="metodo-label">App Móvil</div>
              </div>
              <div className="metodo-item">
                <div className="metodo-icon">🏢</div>
                <div className="metodo-label">Caja</div>
              </div>
            </div>
          </Card>
        </>
      )}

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
        .padres-pagos {
          padding: var(--spacing-6);
        }
        .page-header {
          margin-bottom: var(--spacing-6);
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
        .child-selector {
          display: flex;
          gap: var(--spacing-2);
          margin-bottom: var(--spacing-4);
          flex-wrap: wrap;
        }
        .child-btn {
          padding: var(--spacing-2) var(--spacing-4);
          border: 2px solid var(--border-color);
          border-radius: var(--radius-md);
          background: var(--bg-card);
          cursor: pointer;
          font-family: var(--font-family);
          font-size: var(--text-sm);
          color: var(--text-primary);
          transition: all 0.3s ease;
          min-height: 44px;
        }
        .child-btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .child-btn.active {
          border-color: var(--primary-500);
          background: var(--primary-50);
          font-weight: var(--font-weight-semibold);
        }
        .child-btn:hover:not(.active) {
          background: var(--gray-50);
        }
        .dashboard-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: var(--spacing-4);
          margin-bottom: var(--spacing-6);
        }
        .empty-message {
          color: var(--text-secondary);
          text-align: center;
          padding: var(--spacing-6) 0;
          margin: 0;
        }
        .pagos-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-2);
        }
        .pagos-header {
          display: grid;
          grid-template-columns: 1fr 2fr 1fr 1fr 1fr;
          gap: var(--spacing-2);
          padding: var(--spacing-2) var(--spacing-3);
          background: var(--gray-50);
          border-radius: var(--radius-md);
          font-weight: var(--font-weight-semibold);
          font-size: var(--text-xs);
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.6px;
        }
        .pago-item {
          display: grid;
          grid-template-columns: 1fr 2fr 1fr 1fr 1fr;
          gap: var(--spacing-2);
          padding: var(--spacing-2) var(--spacing-3);
          background: var(--gray-50);
          border-radius: var(--radius-md);
          align-items: center;
          font-size: var(--text-sm);
          transition: all 0.3s ease;
        }
        .pago-item:hover {
          background: var(--gray-100);
        }
        @media (prefers-reduced-motion: reduce) {
          .pago-item {
            transition: none;
          }
          .pago-item:hover {
            background: var(--gray-50);
          }
        }
        .pago-fecha {
          color: var(--text-secondary);
        }
        .pago-concepto {
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
        }
        .pago-monto {
          font-weight: var(--font-weight-semibold);
        }
        .pago-estado {
          display: flex;
          align-items: center;
          gap: var(--spacing-2);
        }
        .pago-medio {
          font-size: var(--text-xs);
          color: var(--text-secondary);
        }
        .pago-accion {
          display: flex;
          justify-content: center;
        }
        .pago-icon {
          font-size: var(--text-xl);
        }
        .badge {
          display: inline-block;
          padding: 2px 10px;
          border-radius: var(--radius-full);
          font-size: var(--text-xs);
          font-weight: var(--font-weight-medium);
        }
        .badge-success {
          background: var(--success-light);
          color: var(--success);
        }
        .badge-warning {
          background: var(--warning-light);
          color: var(--warning);
        }
        .deuda-card {
          margin-top: var(--spacing-4);
        }
        .deuda-warning {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-4);
          background: var(--warning-light);
          border-radius: var(--radius-md);
          border: 1px solid var(--warning);
          gap: var(--spacing-4);
          flex-wrap: wrap;
        }
        .deuda-total {
          font-weight: var(--font-weight-semibold);
          color: var(--warning-dark);
          font-size: var(--text-base);
        }
        .deuda-detalle {
          font-size: var(--text-sm);
          color: var(--text-secondary);
        }
        .metodos-card {
          margin-top: var(--spacing-4);
        }
        .metodos-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
          gap: var(--spacing-3);
        }
        .metodo-item {
          padding: var(--spacing-3);
          text-align: center;
          background: var(--gray-50);
          border-radius: var(--radius-md);
          border: 1px solid var(--border-color);
          transition: all 0.3s ease;
          cursor: default;
        }
        .metodo-item:hover {
          transform: translateY(-2px);
          box-shadow: var(--shadow-sm);
        }
        @media (prefers-reduced-motion: reduce) {
          .metodo-item {
            transition: none;
          }
          .metodo-item:hover {
            transform: none;
          }
        }
        .metodo-icon {
          font-size: var(--text-2xl);
          margin-bottom: var(--spacing-1);
        }
        .metodo-label {
          font-size: var(--text-sm);
          color: var(--text-secondary);
        }
        @media (max-width: 768px) {
          .padres-pagos {
            padding: var(--spacing-4);
          }
          .dashboard-stats {
            grid-template-columns: 1fr 1fr;
          }
          .pagos-header {
            display: none;
          }
          .pago-item {
            grid-template-columns: 1fr 1fr;
            gap: var(--spacing-1);
            padding: var(--spacing-3);
          }
          .pago-fecha {
            grid-column: 1 / 2;
          }
          .pago-concepto {
            grid-column: 2 / 3;
            text-align: right;
          }
          .pago-monto {
            grid-column: 1 / 2;
          }
          .pago-estado {
            grid-column: 2 / 3;
            justify-content: flex-end;
          }
          .pago-accion {
            grid-column: 1 / -1;
            justify-content: center;
            padding-top: var(--spacing-2);
            border-top: 1px solid var(--border-color);
          }
          .deuda-warning {
            flex-direction: column;
            text-align: center;
          }
          .metodos-grid {
            grid-template-columns: 1fr 1fr;
          }
          .child-selector {
            flex-direction: column;
          }
        }
        @media (max-width: 480px) {
          .dashboard-stats {
            grid-template-columns: 1fr;
          }
          .metodos-grid {
            grid-template-columns: 1fr 1fr;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .child-btn {
            transition: none;
          }
          .metodo-item {
            transition: none;
          }
        }
        @media (prefers-contrast: high) {
          .child-btn {
            border: 2px solid var(--text-secondary);
          }
          .child-btn.active {
            border: 2px solid var(--text-primary);
          }
          .child-btn:focus-visible {
            outline: 3px solid var(--text-primary);
            outline-offset: 3px;
          }
          .deuda-warning {
            border: 2px solid var(--text-primary);
          }
          .metodo-item {
            border: 2px solid var(--text-secondary);
          }
        }
      `}</style>
    </div>
  );
};

export default PadresPagos;