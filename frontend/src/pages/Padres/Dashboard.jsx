/**
 * ============================================
 * PADRES DASHBOARD - Panel de padres
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import KpiCard from '../../components/features/dashboard/KpiCard';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const PadresDashboard = () => {
  const { user } = useAuth();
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
          { id: 1, title: 'Nota publicada', description: 'Juan ha obtenido 18 en Matemática', time: 'Hace 2 horas', type: 'grade' },
          { id: 2, title: 'Asistencia', description: 'María tuvo una tardanza hoy', time: 'Hace 4 horas', type: 'attendance' },
          { id: 3, title: 'Pago pendiente', description: 'Cuota de pensión por vencer', time: 'Hace 1 día', type: 'payment' },
        ]);
      } catch (error) {
        console.error('Error al cargar datos:', error);
        toast.error('Error al cargar datos');
      } finally {
        setLoading(false);
      }
    };
    loadChildren();
  }, [user]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
        <Spinner size="lg" label="Cargando panel padres..." />
      </div>
    );
  }

  return (
    <div className="padres-dashboard fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            👨‍👩‍👧‍👦 ¡Bienvenido, {user?.nombres || 'Padre'}!
          </h1>
          <p className="page-subtitle">Panel de seguimiento académico de tus hijos</p>
        </div>
      </div>

      {children.length > 1 && (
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
      )}

      {selectedChild && (
        <>
          <Card title={`📋 ${selectedChild.nombres} ${selectedChild.apellidos}`} className="child-card">
            <div className="child-info-grid">
              <div><strong>Grado:</strong> {selectedChild.grado}</div>
              <div><strong>Sección:</strong> {selectedChild.seccion}</div>
              <div>
                <strong>Estado:</strong> 
                <span className={`badge ${selectedChild.estado === 'Regular' ? 'badge-success' : 'badge-warning'}`}>
                  {selectedChild.estado}
                </span>
              </div>
              <div>
                <strong>Deuda:</strong> 
                <span className={selectedChild.deuda > 0 ? 'deuda-pendiente' : 'deuda-cero'}>
                  {selectedChild.deuda > 0 ? `S/. ${selectedChild.deuda.toFixed(2)}` : 'Sin deuda'}
                </span>
              </div>
            </div>
          </Card>

          <div className="dashboard-stats">
            <KpiCard
              title="Promedio General"
              value={selectedChild.promedio.toFixed(1)}
              icon="📊"
              color="blue"
            />
            <KpiCard
              title="Asistencia"
              value={`${selectedChild.asistencia}%`}
              icon="✅"
              color={selectedChild.asistencia >= 80 ? 'green' : 'orange'}
            />
            <KpiCard
              title="Deuda Pendiente"
              value={selectedChild.deuda > 0 ? `S/. ${selectedChild.deuda.toFixed(2)}` : '✓'}
              icon="💰"
              color={selectedChild.deuda > 0 ? 'red' : 'green'}
            />
            <KpiCard
              title="Estado"
              value={selectedChild.estado}
              icon={selectedChild.estado === 'Regular' ? '📈' : '📉'}
              color={selectedChild.estado === 'Regular' ? 'green' : 'orange'}
            />
          </div>

          <div className="dashboard-grid">
            <Card 
              title="📝 Rendimiento Académico"
              subtitle="Últimas calificaciones"
              headerActions={
                <Link to="/padres/seguimiento" className="btn btn-sm btn-secondary">
                  Ver más →
                </Link>
              }
            >
              <div className="rendimiento-list">
                <div className="rendimiento-item">
                  <span>Matemática</span>
                  <span className="nota-alta">17</span>
                </div>
                <div className="rendimiento-item">
                  <span>Comunicación</span>
                  <span className="nota-alta">16</span>
                </div>
                <div className="rendimiento-item">
                  <span>Ciencia</span>
                  <span className="nota-alta">18</span>
                </div>
                <div className="rendimiento-item">
                  <span>Historia</span>
                  <span className="nota-media">12</span>
                </div>
              </div>
            </Card>

            <Card 
              title="🔔 Notificaciones"
              subtitle="Actividad reciente"
              headerActions={
                <button 
                  className="btn btn-sm btn-secondary" 
                  onClick={() => setNotifications([])}
                  aria-label="Limpiar notificaciones"
                >
                  Limpiar
                </button>
              }
            >
              {notifications.length === 0 ? (
                <p className="empty-message">No hay notificaciones</p>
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

          <Card title="⚡ Acciones Rápidas" className="actions-card">
            <div className="actions-grid">
              <Link to="/padres/seguimiento">
                <button className="btn btn-primary">📊 Ver rendimiento</button>
              </Link>
              <Link to="/padres/pagos">
                <button className="btn btn-secondary">💰 Estado de pagos</button>
              </Link>
              <button className="btn btn-secondary">📬 Contactar docente</button>
              <button className="btn btn-secondary">📋 Solicitar reporte</button>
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
        .padres-dashboard {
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
        .child-card {
          margin-bottom: var(--spacing-4);
        }
        .child-info-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
          gap: var(--spacing-2);
        }
        .deuda-pendiente {
          color: var(--error);
          font-weight: var(--font-weight-semibold);
        }
        .deuda-cero {
          color: var(--success);
          font-weight: var(--font-weight-semibold);
        }
        .dashboard-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: var(--spacing-4);
          margin-bottom: var(--spacing-6);
        }
        .dashboard-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--spacing-6);
          margin-bottom: var(--spacing-6);
        }
        .rendimiento-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-2);
        }
        .rendimiento-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-2) var(--spacing-3);
          background: var(--gray-50);
          border-radius: var(--radius-md);
        }
        .nota-alta {
          font-weight: var(--font-weight-bold);
          color: var(--success);
          font-size: var(--text-base);
        }
        .nota-media {
          font-weight: var(--font-weight-bold);
          color: var(--warning);
          font-size: var(--text-base);
        }
        .notifications-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-2);
        }
        .notification-item {
          padding: var(--spacing-2) var(--spacing-3);
          background: var(--gray-50);
          border-radius: var(--radius-md);
          border-left: 3px solid var(--gray-400);
        }
        .notification-item.type-grade {
          border-left-color: var(--primary-500);
        }
        .notification-item.type-attendance {
          border-left-color: var(--warning);
        }
        .notification-item.type-payment {
          border-left-color: var(--error);
        }
        .notification-title {
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
          font-size: var(--text-sm);
        }
        .notification-description {
          font-size: var(--text-sm);
          color: var(--text-secondary);
        }
        .notification-time {
          font-size: var(--text-xs);
          color: var(--text-secondary);
          margin-top: var(--spacing-1);
        }
        .empty-message {
          color: var(--text-secondary);
          text-align: center;
          padding: var(--spacing-6) 0;
          margin: 0;
        }
        .actions-card {
          margin-top: var(--spacing-4);
        }
        .actions-grid {
          display: flex;
          gap: var(--spacing-3);
          flex-wrap: wrap;
        }
        .btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: var(--spacing-2) var(--spacing-4);
          border: none;
          border-radius: var(--radius-md);
          font-size: var(--text-sm);
          font-weight: var(--font-weight-medium);
          cursor: pointer;
          transition: all 0.3s ease;
          min-height: 44px;
          min-width: 44px;
          justify-content: center;
          font-family: var(--font-family);
          text-decoration: none;
        }
        .btn:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .btn-primary {
          background: var(--primary-500);
          color: white;
        }
        .btn-primary:hover {
          background: var(--primary-600);
        }
        .btn-secondary {
          background: var(--gray-200);
          color: var(--text-primary);
        }
        .btn-secondary:hover {
          background: var(--gray-300);
        }
        .btn-sm {
          padding: var(--spacing-1) var(--spacing-2);
          font-size: var(--text-xs);
          min-height: 32px;
          min-width: 32px;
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
        .badge-danger {
          background: var(--error-light);
          color: var(--error);
        }
        @media (max-width: 1024px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 768px) {
          .padres-dashboard {
            padding: var(--spacing-4);
          }
          .dashboard-stats {
            grid-template-columns: 1fr 1fr;
          }
          .child-info-grid {
            grid-template-columns: 1fr 1fr;
          }
          .actions-grid {
            flex-direction: column;
          }
          .actions-grid .btn {
            width: 100%;
          }
        }
        @media (max-width: 480px) {
          .dashboard-stats {
            grid-template-columns: 1fr;
          }
          .child-info-grid {
            grid-template-columns: 1fr;
          }
          .child-selector {
            flex-direction: column;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .child-btn {
            transition: none;
          }
          .btn {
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
          .btn-primary {
            border: 2px solid var(--text-primary);
          }
          .notification-item {
            border-left-width: 4px;
          }
        }
      `}</style>
    </div>
  );
};

export default PadresDashboard;