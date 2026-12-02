import React from 'react';

export interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** Resalta la tarjeta con acento dorado (o rojo suave en modo Visión Nocturna) */
  variant?: 'default' | 'hero' | 'subtle';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  onClick?: () => void;
}

const PADDING_MAP = {
  none: '0px',
  sm: '12px',
  md: '18px',
  lg: '22px',
} as const;

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  style,
  variant = 'default',
  padding = 'md',
  onClick,
}) => {
  const isHero = variant === 'hero';
  const isSubtle = variant === 'subtle';

  const baseStyle: React.CSSProperties = {
    background: isHero
      ? 'var(--mw-surface-hero)'
      : isSubtle
        ? 'var(--mw-surface-subtle)'
        : 'var(--mw-surface)',
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
    border: isHero ? '1px solid var(--mw-border-hero)' : '1px solid var(--mw-border)',
    borderRadius: '20px',
    padding: PADDING_MAP[padding],
    boxShadow: isHero ? 'var(--mw-card-hero-shadow)' : 'var(--mw-card-shadow)',
    transition: 'border-color 180ms ease, background 220ms ease, box-shadow 220ms ease',
    cursor: onClick ? 'pointer' : undefined,
    ...style,
  };

  return (
    <div
      className={className}
      style={baseStyle}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {children}
    </div>
  );
};
