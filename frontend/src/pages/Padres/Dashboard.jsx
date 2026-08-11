/**
 * ============================================
 * PADRES DASHBOARD - Panel de padres
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useI18n } from '../../i18n/I18nContext';
import KpiCard from '../../components/features/dashboard/KpiCard';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const PadresDashboard = () => {
  const { user } = useAuth();
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const loadChildren = async () => {
      try {
        setLoading(true);
        const childrenData = [
          { 
            id: 1, 
            nombres: 'Juan Carlos', 
            apellidos: 'Pérez Gómez', 
            grado: '2° Primaria', 
            seccion: 'A',
            promedio: 16.5,
            asistencia: 92,
            deuda: 0,
            estado: 'Regular'
          },
          { 
            id: 2, 
            nombres: 'María Fernanda', 
            apellidos: 'Pérez Gómez', 
            grado: '3° Primaria', 
            seccion: 'B',
            promedio: 14.2,
            asistencia: 85,
            deuda: 50.00,
            estado: 'En recuperación'
          },
        ];
        setChildren(childrenData);
        setSelectedChild(childrenData[0]);

        setNotifications([
          { id: 1, title: t('padre.notifGrade'), description: t('padre.notifGradeDesc'), time: t('padre.hoursAgo').replace('{n}', '2'), type: 'grade' },
          { id: 2, title: t('padre.notifAttendance'), description: t('padre.notifAttendanceDesc'), time: t('padre.hoursAgo').replace('{n}', '4'), type: 'attendance' },
          { id: 3, title: t('padre.notifPayment'), description: t('padre.notifPaymentDesc'), time: t('padre.dayAgo'), type: 'payment' },
        ]);
      } catch (error) {
        console.error('Error al cargar datos:', error);
        toast.error(t('padre.errorLoad'));
      } finally {
        setLoading(false);
      }
    };
    loadChildren();
  }, [user, t]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label={t('padre.loadingPanel')} />
      </div>
    );
  }

  return (
    <div className="padres-dashboard fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            👨‍👩‍👧‍👦 {t('padre.welcome').replace('{name}', user?.nombres || t('padre.welcomeFallback'))}
          </h1>
          <p className="page-subtitle">{t('padre.subtitle')}</p>
        </div>
      </div>

      {children.length > 1 && (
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
      )}

      {selectedChild && (
        <>
          <Card title={`📋 ${selectedChild.nombres} ${selectedChild.apellidos}`} className="child-card">
            <div className="child-info-grid">
              <div><strong>{t('padre.grade')}</strong> {selectedChild.grado}</div>
              <div><strong>{t('padre.section')}</strong> {selectedChild.seccion}</div>
              <div>
                <strong>{t('padre.status')}</strong> 
                <span className={`badge ${selectedChild.estado === 'Regular' ? 'badge-success' : 'badge-warning'}`}>
                  {selectedChild.estado === 'Regular' ? t('padre.regular') : t('padre.recovery')}
                </span>
              </div>
              <div>
                <strong>{t('padre.debt')}</strong> 
                <span className={selectedChild.deuda > 0 ? 'deuda-pendiente' : 'deuda-cero'}>
                  {selectedChild.deuda > 0 ? `S/. ${selectedChild.deuda.toFixed(2)}` : t('padre.noDebt')}
                </span>
              </div>
            </div>
          </Card>

          <div className="dashboard-stats">
            <KpiCard
              title={t('padre.generalAvg')}
              value={selectedChild.promedio.toFixed(1)}
              icon="📊"
              color="blue"
            />
            <KpiCard
              title={t('padre.attendance')}
              value={`${selectedChild.asistencia}%`}
              icon="✅"
              color={selectedChild.asistencia >= 80 ? 'green' : 'orange'}
            />
            <KpiCard
              title={t('padre.pendingDebt')}
              value={selectedChild.deuda > 0 ? `S/. ${selectedChild.deuda.toFixed(2)}` : '✓'}
              icon="💰"
              color={selectedChild.deuda > 0 ? 'red' : 'green'}
            />
            <KpiCard
              title={t('padre.state')}
              value={selectedChild.estado === 'Regular' ? t('padre.regular') : t('padre.recovery')}
              icon={selectedChild.estado === 'Regular' ? '📈' : '📉'}
              color={selectedChild.estado === 'Regular' ? 'green' : 'orange'}
            />
          </div>

          <div className="dashboard-grid">
            <Card 
              title={`📝 ${t('padre.academicPerf')}`}
              subtitle={t('padre.recentGrades')}
              headerActions={
                <Link to="/padres/seguimiento" className="btn btn-sm btn-secondary">
                  {t('padre.viewMore')}
                </Link>
              }
            >
              <div className="rendimiento-list">
                <div className="rendimiento-item">
                  <span>{t('padre.math')}</span>
                  <span className="nota-alta">17</span>
                </div>
                <div className="rendimiento-item">
                  <span>{t('padre.communication')}</span>
                  <span className="nota-alta">16</span>
                </div>
                <div className="rendimiento-item">
                  <span>{t('padre.science')}</span>
                  <span className="nota-alta">18</span>
                </div>
                <div className="rendimiento-item">
                  <span>{t('padre.history')}</span>
                  <span className="nota-media">12</span>
                </div>
              </div>
            </Card>

            <Card 
              title={`🔔 ${t('padre.notifications')}`}
              subtitle={t('padre.recentActivity')}
              headerActions={
                <button 
                  className="btn btn-sm btn-secondary" 
                  onClick={() => setNotifications([])}
                  aria-label={t('padre.clearNotif')}
                >
                  {t('padre.clear')}
                </button>
              }
            >
              {notifications.length === 0 ? (
                <p className="empty-message">{t('padre.noNotifs')}</p>
              ) : (
                <div className="notifications-list">
                  {notifications.map((notif) => (
                    <div key={notif.id} className={`notification-item type-${notif.type}`}>
                      <div className="notification-title">{notif.title}</div>
                      <div className="notification-description">{notif.description}</div>
                      <div className="notification-time">{notif.time}</div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <Card title={`⚡ ${t('padre.quickActions')}`} className="actions-card">
            <div className="actions-grid">
              <Link to="/padres/seguimiento">
                <button className="btn btn-primary">📊 {t('padre.viewPerf')}</button>
              </Link>
              <Link to="/padres/pagos">
                <button className="btn btn-secondary">💰 {t('padre.paymentStatus')}</button>
              </Link>
              <button className="btn btn-secondary">📬 {t('padre.contactTeacher')}</button>
              <button className="btn btn-secondary">📋 {t('padre.requestReport')}</button>
            </div>
          </Card>
        </>
      )}

    </div>
  );
};

export default PadresDashboard;