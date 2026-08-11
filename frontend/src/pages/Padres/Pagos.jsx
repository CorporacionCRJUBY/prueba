/**
 * ============================================
 * PADRES PAGOS - Consulta de pagos
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useI18n } from '../../i18n/I18nContext';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import KpiCard from '../../components/features/dashboard/KpiCard';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';

const PadresPagos = () => {
  const { user } = useAuth();
  const { t } = useI18n();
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
          { fecha: '2025-03-01', concepto: t('padre.pensionInstallment').replace('{n}', '1'), monto: 50.00, estado: 'Pagado', medio: t('padre.cash') },
          { fecha: '2025-04-01', concepto: t('padre.pensionInstallment').replace('{n}', '2'), monto: 50.00, estado: 'Pagado', medio: t('padre.transfer') },
          { fecha: '2025-05-01', concepto: t('padre.pensionInstallment').replace('{n}', '3'), monto: 50.00, estado: 'Pendiente', medio: '-' },
          { fecha: '2025-06-01', concepto: t('padre.pensionInstallment').replace('{n}', '4'), monto: 50.00, estado: 'Pendiente', medio: '-' },
          { fecha: '2025-04-15', concepto: t('padre.educationalMaterials'), monto: 30.00, estado: 'Pagado', medio: t('padre.cash') },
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
        toast.error(t('padre.errorLoad'));
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user, t]);

  const handlePagar = (pago) => {
    toast.success(`Procesando pago de ${pago.concepto}...`);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label={t('padre.loadingPanel')} />
      </div>
    );
  }

  return (
    <div className="padres-pagos fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">💰 {t('padre.payments')}</h1>
          <p className="page-subtitle">{t('padre.paymentsHistory')}</p>
        </div>
      </div>

      <div className="child-selector">
        {children.map((child) => (
          <button
            key={child.id}
            className={`child-btn ${selectedChild?.id === child.id ? 'active' : ''}`}
            onClick={() => setSelectedChild(child)}
            aria-label={t('padre.selectChild').replace('{name}', `${child.nombres} ${child.apellidos}`)}
          >
            {child.nombres} {child.apellidos}
          </button>
        ))}
      </div>

      {selectedChild && (
        <>
          <div className="dashboard-stats">
            <KpiCard
              title={t('padre.totalPaid')}
              value={`S/. ${stats.totalPagado.toFixed(2)}`}
              icon="✅"
              color="green"
            />
            <KpiCard
              title={t('padre.pending')}
              value={`S/. ${stats.totalPendiente.toFixed(2)}`}
              icon="⏰"
              color="orange"
            />
            <KpiCard
              title={t('padre.installmentsPaid')}
              value={stats.cuotasPagadas}
              icon="📊"
              color="blue"
            />
            <KpiCard
              title={t('padre.overdue')}
              value={stats.vencidas}
              icon="⚠️"
              color="red"
            />
          </div>

          <Card title={`📋 ${t('padre.paymentHistory')}`}>
            {pagos.length === 0 ? (
              <p className="empty-message">{t('padre.noNotifs')}</p>
            ) : (
              <div className="pagos-list">
                <div className="pagos-header">
                  <span>{t('padre.date')}</span>
                  <span>{t('padre.concept')}</span>
                  <span>{t('padre.amount')}</span>
                  <span>{t('padre.paymentStatusCol')}</span>
                  <span>{t('padre.action')}</span>
                </div>
                {pagos.map((pago, index) => (
                  <div key={index} className="pago-item">
                    <span className="pago-fecha">{pago.fecha}</span>
                    <span className="pago-concepto">{pago.concepto}</span>
                    <span className="pago-monto">S/. {pago.monto.toFixed(2)}</span>
                    <span className="pago-estado">
                      <span className={`badge ${pago.estado === 'Pagado' ? 'badge-success' : 'badge-warning'}`}>
                        {pago.estado === 'Pagado' ? t('padre.paid') : t('padre.pending')}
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
                          aria-label={`${t('padre.pay')} ${pago.concepto}`}
                        >
                          {t('padre.pay')}
                        </Button>
                      )}
                      {pago.estado === 'Pagado' && (
                        <span className="pago-icon" aria-label={t('padre.paid')}>✅</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {stats.totalPendiente > 0 && (
            <Card title={`⚠️ ${t('padre.debtSummary')}`} className="deuda-card">
              <div className="deuda-warning">
                <div className="deuda-info">
                  <div className="deuda-total">
                    {t('padre.debtSummaryDesc').replace('{amount}', stats.totalPendiente.toFixed(2))}
                  </div>
                  <div className="deuda-detalle">
                    {t('padre.overdueWarning').replace('{n}', stats.vencidas)}
                  </div>
                </div>
                <Button variant="warning">
                  📋 {t('padre.viewPaymentPlan')}
                </Button>
              </div>
            </Card>
          )}

          <Card title={`💳 ${t('padre.paymentMethods')}`} className="metodos-card">
            <div className="metodos-grid">
              <div className="metodo-item">
                <div className="metodo-icon">🏦</div>
                <div className="metodo-label">{t('padre.transfer')}</div>
              </div>
              <div className="metodo-item">
                <div className="metodo-icon">💳</div>
                <div className="metodo-label">{t('padre.card')}</div>
              </div>
              <div className="metodo-item">
                <div className="metodo-icon">📱</div>
                <div className="metodo-label">{t('padre.mobileApp')}</div>
              </div>
              <div className="metodo-item">
                <div className="metodo-icon">🏢</div>
                <div className="metodo-label">{t('padre.office')}</div>
              </div>
            </div>
          </Card>
        </>
      )}

    </div>
  );
};

export default PadresPagos;