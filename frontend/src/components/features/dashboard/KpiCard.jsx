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
      <style>{`
        .stat-card {
          display: flex;
          align-items: center;
          gap: var(--spacing-4);
          padding: var(--spacing-4);
          background: var(--bg-card);
          border-radius: var(--radius-lg);
          border: 1px solid var(--border-color);
          box-shadow: var(--shadow-sm);
          transition: all 0.3s ease;
        }
        .stat-card:hover {
          box-shadow: var(--shadow-md);
          transform: translateY(-2px);
        }
        .stat-card:focus-visible {
          outline: 3px solid var(--primary-500);
          outline-offset: 2px;
        }
        .stat-icon {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: var(--text-xl);
          flex-shrink: 0;
        }
        .stat-content {
          flex: 1;
          min-width: 0;
        }
        .stat-value {
          font-size: var(--text-2xl);
          font-weight: var(--font-weight-bold);
          color: var(--text-primary);
          line-height: 1.2;
        }
        .stat-label {
          font-size: var(--text-sm);
          color: var(--text-secondary);
          font-weight: var(--font-weight-medium);
        }
        .stat-sub {
          font-size: var(--text-xs);
          color: var(--text-secondary);
          margin-top: var(--spacing-1);
        }
        @media (prefers-reduced-motion: reduce) {
          .stat-card {
            transition: none;
          }
          .stat-card:hover {
            transform: none;
          }
        }
        @media (max-width: 480px) {
          .stat-card {
            padding: var(--spacing-3);
          }
          .stat-icon {
            width: 40px;
            height: 40px;
            font-size: var(--text-base);
          }
          .stat-value {
            font-size: var(--text-xl);
          }
        }
        @media (prefers-contrast: high) {
          .stat-card {
            border: 2px solid var(--text-primary);
          }
          .stat-card:focus-visible {
            outline: 3px solid var(--text-primary);
            outline-offset: 3px;
          }
        }
      `}</style>
    </div>
  );
};

export default KpiCard;