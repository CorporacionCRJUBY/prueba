/**
 * ============================================
 * KPI CARD - Tarjeta de indicadores
 * ============================================
 * Accessible-First Design + Functional Minimalism
 * Cumple con WCAG 2.1 AA y Sección 508
 */

import React from 'react';

const KpiCard = ({ 
  title, 
  value, 
  icon, 
  color = 'blue',
  subtitle,
  trend,
  className = ''
}) => {
  const colors = {
    blue: { bg: 'var(--primary-50)', color: 'var(--primary-500)' },
    green: { bg: 'var(--success-light)', color: 'var(--success)' },
    orange: { bg: 'var(--warning-light)', color: 'var(--warning)' },
    red: { bg: 'var(--error-light)', color: 'var(--error)' },
    purple: { bg: 'var(--secondary-50)', color: 'var(--secondary-500)' },
    cyan: { bg: 'var(--info-light)', color: 'var(--info)' }
  };

  const style = colors[color] || colors.blue;

  return (
    <div className={`stat-card ${className}`} role="article" aria-label={title}>
      <div className="stat-icon" style={{ 
        background: style.bg, 
        color: style.color 
      }}>
        <span aria-hidden="true">{icon}</span>
      </div>
      <div className="stat-content">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{title}</div>
        {subtitle && <div className="stat-sub">{subtitle}</div>}
        {trend && (
          <div 
            className="stat-trend"
            style={{
              color: trend.isPositive ? 'var(--success)' : 'var(--error)',
              marginTop: 'var(--spacing-1)',
              fontWeight: 'var(--font-weight-medium)'
            }}
            aria-label={`Tendencia: ${trend.isPositive ? 'positiva' : 'negativa'} ${trend.value}%`}
          >
            {trend.isPositive ? '↑' : '↓'} {trend.value}% {trend.label || ''}
          </div>
        )}
      </div>
      
    </div>
  );
};

export default KpiCard;