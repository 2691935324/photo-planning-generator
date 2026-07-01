// 统一的设计组件和样式 — 终末地风格
// 纯白底 / 黑字 / 细灰线 / 黄色小方块点缀

import React, { useState, useEffect } from 'react';

// ==================== 设计 Token ====================

export const colors = {
  bg: '#ffffff',
  text: '#1a1a1a',
  textSecondary: '#666666',
  textTertiary: '#999999',
  accent: '#EDEA46',
  border: '#d0d0d0',
  borderLight: '#e8e8e8',
};

// ==================== 响应式 Hook ====================

export function useResponsive() {
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      setIsMobile(width < 768);
      setIsTablet(width >= 768 && width < 1024);
      setIsDesktop(width >= 1024);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return { isMobile, isTablet, isDesktop };
}

// ==================== 通用组件 ====================

/** 黄色小方块装饰 (8x8px) */
export const YellowBullet = () => (
  <div
    style={{
      width: '8px',
      height: '8px',
      backgroundColor: colors.accent,
      flexShrink: 0,
    }}
  />
);

/** 标签文字: ■ STYLE */
export const LabelText = ({
  children,
  style = {},
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', ...style }}>
    <YellowBullet />
    <span
      style={{
        fontSize: '10px',
        fontWeight: '700',
        color: colors.textTertiary,
        letterSpacing: '0.14em',
        fontFamily: '"Courier New", monospace',
        textTransform: 'uppercase',
      }}
    >
      {children}
    </span>
  </div>
);

/** 大号黑底按钮 */
export const BlackButton = ({
  children,
  disabled = false,
  onClick,
  style = {},
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px',
      padding: '12px 24px',
      backgroundColor: colors.text,
      color: colors.bg,
      border: 'none',
      fontSize: '12px',
      fontWeight: '700',
      letterSpacing: '0.06em',
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.4 : 1,
      textDecoration: 'none',
      fontFamily: 'inherit',
      transition: 'opacity 0.15s',
      ...style,
    }}
    onMouseEnter={(e) => {
      if (!disabled) e.currentTarget.style.opacity = '0.8';
    }}
    onMouseLeave={(e) => {
      if (!disabled) e.currentTarget.style.opacity = '1';
    }}
  >
    {children}
  </button>
);

/** 细线分隔符 */
export const Divider = ({ style = {} }: { style?: React.CSSProperties }) => (
  <div
    style={{
      height: '1px',
      backgroundColor: colors.border,
      width: '100%',
      ...style,
    }}
  />
);

// ==================== Navbar ====================

export const navbarStyles = {
  sticky: {
    position: 'sticky' as const,
    top: 0,
    zIndex: 100,
    backgroundColor: '#ffffff',
    borderBottom: `1px solid ${colors.border}`,
    padding: '16px 0',
  },
  eyebrow: {
    fontSize: '10px',
    fontWeight: '700',
    color: colors.textTertiary,
    letterSpacing: '0.16em',
    fontFamily: '"Courier New", monospace',
    textTransform: 'uppercase' as const,
    marginBottom: '6px',
  },
  title: {
    fontSize: '18px',
    fontWeight: '700',
    color: colors.text,
    margin: 0,
    letterSpacing: '-0.01em',
  },
};

// ==================== Card ====================

export const cardStyles = {
  container: {
    backgroundColor: '#ffffff',
    border: `1px solid ${colors.border}`,
    transition: 'border-color 0.15s',
    padding: '20px 24px',
    textDecoration: 'none' as const,
    display: 'block' as const,
  },
  containerHover: {
    borderColor: colors.text,
  },
};

// ==================== Form ====================

export const inputStyles = {
  base: {
    width: '100%' as const,
    padding: '12px 16px',
    fontSize: '14px',
    color: colors.text,
    backgroundColor: '#ffffff',
    border: `1px solid ${colors.border}`,
    fontFamily: 'inherit',
    boxSizing: 'border-box' as const,
    outline: 'none',
  },
  focus: {
    borderColor: colors.text,
  },
  label: {
    fontSize: '11px',
    fontWeight: '700',
    color: colors.textTertiary,
    letterSpacing: '0.12em',
    fontFamily: '"Courier New", monospace',
    textTransform: 'uppercase' as const,
    marginBottom: '8px',
  },
  textarea: {
    width: '100%' as const,
    padding: '12px 16px',
    fontSize: '14px',
    color: colors.text,
    backgroundColor: '#ffffff',
    border: `1px solid ${colors.border}`,
    fontFamily: 'inherit',
    boxSizing: 'border-box' as const,
    outline: 'none',
    resize: 'vertical' as const,
    minHeight: '100px',
  },
};

// ==================== Empty State ====================

export const emptyStateStyles = {
  container: {
    padding: '64px 32px',
    textAlign: 'center' as const,
    border: `1px solid ${colors.border}`,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: '18px',
    fontWeight: '700',
    color: colors.text,
    margin: '0 0 8px 0',
    letterSpacing: '-0.01em',
  },
  description: {
    color: colors.textSecondary,
    fontSize: '14px',
    lineHeight: '1.6',
    maxWidth: '360px',
    margin: '0 auto 24px',
  },
};

// ==================== Layout ====================

export const layoutStyles = {
  container: (padding: string) => ({
    maxWidth: '1200px',
    margin: '0 auto',
    padding: padding || '0 24px',
    minHeight: '100vh',
    backgroundColor: '#ffffff',
  }),
  grid: {
    responsive: (isMobile: boolean) => ({
      display: 'grid',
      gridTemplateColumns: isMobile
        ? '1fr'
        : 'repeat(auto-fill, minmax(300px, 1fr))',
      gap: '-1px 0', // border collapse effect
      marginTop: '0',
    }),
  },
};

// ==================== Export: React.FC for backward compat ====================

export const StyleTag = ({
  children,
}: {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
}) => <LabelText>{children}</LabelText>;
