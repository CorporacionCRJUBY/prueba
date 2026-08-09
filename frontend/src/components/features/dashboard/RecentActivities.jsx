/**
 * ============================================
 * RECENT ACTIVITIES - Actividades recientes
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React from 'react';
import Spinner from '../../common/Spinner';

const RecentActivities = ({ activities = [], loading = false }) => {
  const getActivityIcon = (type) => {
    const icons = {
      student: '👨‍🎓',
      payment: '💰',
      attendance: '✅',
      grade: '📝',
      warning: '⚠️',
      info: 'ℹ️',
      course: '📚',
      teacher: '👨‍🏫',
      event: '📅',
      notification: '🔔'
    };
    return icons[type] || '📌';
  };

  const getActivityColor = (type) => {
    const colors = {
      student: '#10b981',
      payment: '#34d399',
      attendance: '#fbbf24',
      grade: '#6366f1',
      warning: '#fb7185',
      info: '#38bdf8',
      course: '#22d3ee',
      teacher: '#a78bfa',
      event: '#f59e0b',
      notification: '#94a3b8'
    };
    return colors[type] || '#94a3b8';
  };

  if (loading) {
    return (
      <div className="recent-activities">
        <div className="recent-title">📋 Actividades Recientes</div>
        <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
          <Spinner size="md" />
        </div>
      </div>
    );
  }

  return (
    <div className="recent-activities" role="feed" aria-label="Actividades recientes">
      <div className="recent-title">📋 Actividades Recientes</div>
      
      {activities.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">📭</div>
          <p>No hay actividades recientes</p>
        </div>
      ) : (
        <div className="activity-list">
          {activities.map((activity, index) => (
            <div 
              key={activity.id || index} 
              className="activity-item"
              role="article"
              aria-label={activity.title}
              style={{
                animation: `fadeIn 0.3s ease ${Math.min(index * 0.05, 0.5)}s both`
              }}
            >
              <div 
                className="activity-icon"
                style={{ 
                  backgroundColor: `${getActivityColor(activity.type)}15`,
                  color: getActivityColor(activity.type)
                }}
                aria-hidden="true"
              >
                <span style={{ fontSize: '18px' }}>
                  {activity.icon || getActivityIcon(activity.type)}
                </span>
              </div>
              <div className="activity-content">
                <div className="activity-title">{activity.title}</div>
                <div className="activity-description">{activity.description}</div>
                {activity.metadata && (
                  <div className="activity-metadata">
                    {activity.metadata.map((item, i) => (
                      <span key={i} className="metadata-tag">
                        {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="activity-time">
                <span className="time-badge">{activity.time}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <style>{`
        .recent-activities {
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          border: 1px solid var(--border-color);
          padding: var(--spacing-5);
          height: 100%;
          box-shadow: var(--shadow-sm);
          transition: all 0.3s ease;
        }
        .recent-activities:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .recent-title {
          font-size: var(--text-base);
          font-weight: var(--font-weight-semibold);
          margin-bottom: var(--spacing-4);
          color: var(--text-primary);
          padding-bottom: var(--spacing-3);
          border-bottom: 1px solid var(--border-color);
        }
        .activity-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-2);
          max-height: 380px;
          overflow-y: auto;
          padding-right: var(--spacing-1);
        }
        .activity-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-3);
          padding: var(--spacing-2) var(--spacing-3);
          border-radius: var(--radius-md);
          background: var(--gray-50);
          transition: all 0.3s ease;
        }
        .activity-item:hover {
          background: var(--gray-100);
          transform: translateX(4px);
        }
        .activity-item:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .activity-icon {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          font-size: 18px;
        }
        .activity-content {
          flex: 1;
          min-width: 0;
        }
        .activity-title {
          font-size: var(--text-sm);
          font-weight: var(--font-weight-medium);
          color: var(--text-primary);
          margin-bottom: 2px;
        }
        .activity-description {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .activity-metadata {
          display: flex;
          gap: var(--spacing-1);
          margin-top: var(--spacing-1);
          flex-wrap: wrap;
        }
        .metadata-tag {
          font-size: var(--text-xs);
          padding: 1px 8px;
          border-radius: var(--radius-full);
          background: var(--gray-200);
          color: var(--text-secondary);
        }
        .activity-time {
          flex-shrink: 0;
          margin-left: var(--spacing-2);
        }
        .time-badge {
          font-size: var(--text-xs);
          color: var(--text-secondary);
          background: var(--gray-200);
          padding: 2px 10px;
          border-radius: var(--radius-full);
          white-space: nowrap;
        }
        .empty-state {
          text-align: center;
          padding: var(--spacing-8) 0;
          color: var(--text-secondary);
        }
        .empty-state .empty-icon {
          font-size: var(--text-2xl);
          margin-bottom: var(--spacing-2);
        }
        .empty-state p {
          font-size: var(--text-sm);
        }
        .activity-list::-webkit-scrollbar {
          width: 4px;
        }
        .activity-list::-webkit-scrollbar-track {
          background: transparent;
        }
        .activity-list::-webkit-scrollbar-thumb {
          background: var(--gray-300);
          border-radius: 4px;
        }
        .activity-list::-webkit-scrollbar-thumb:hover {
          background: var(--gray-400);
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .activity-item {
            transition: none;
          }
          .activity-item:hover {
            transform: none;
          }
          .activity-item {
            animation: none;
          }
        }
        @media (max-width: 768px) {
          .recent-activities {
            padding: var(--spacing-4);
          }
          .activity-item {
            padding: var(--spacing-2);
          }
          .activity-icon {
            width: 32px;
            height: 32px;
            font-size: 14px;
          }
          .activity-title {
            font-size: var(--text-sm);
          }
          .activity-description {
            font-size: var(--text-xs);
          }
          .time-badge {
            font-size: var(--text-xs);
            padding: 1px 8px;
          }
        }
        @media (prefers-contrast: high) {
          .activity-item {
            border: 1px solid var(--text-secondary);
          }
          .activity-item:focus-visible {
            outline: 3px solid var(--text-primary);
            outline-offset: 3px;
          }
        }
      `}</style>
    </div>
  );
};

export default RecentActivities;