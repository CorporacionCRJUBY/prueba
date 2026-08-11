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

    </div>
  );
};

export default RecentActivities;