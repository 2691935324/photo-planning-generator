// 🎨 设计系统配置
// 基于现代化 UI/UX 最佳实践

export const designTokens = {
  // 配色方案
  colors: {
    // 主色调
    primary: {
      main: '#EDEA46',
      hover: '#D9D63D',
      light: '#F9F8E0',
      shadow: 'rgba(237, 234, 70, 0.3)'
    },

    // 中性色
    neutral: {
      surface: '#FFFFFF',
      background: '#F8F9FA',
      base: '#C9C9C9',
      border: 'rgba(0, 0, 0, 0.08)',
      borderHover: 'rgba(0, 0, 0, 0.12)'
    },

    // 文字颜色
    text: {
      primary: '#1A1A0A',
      secondary: '#4A4F58',
      tertiary: '#8C929B',
      quaternary: '#D9D9D9'
    },

    // 功能色
    semantic: {
      success: '#22C55E',
      warning: '#F59E0B',
      error: '#EF4444',
      info: '#3B82F6'
    }
  },

  // 字体系统
  typography: {
    fontFamily: {
      sans: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    },

    fontSize: {
      h1: '32px',
      h2: '24px',
      h3: '20px',
      body: '15px',
      small: '13px',
      caption: '11px'
    },

    fontWeight: {
      regular: '400',
      medium: '500',
      semibold: '600',
      bold: '700'
    },

    letterSpacing: {
      tight: '-0.02em',
      normal: '-0.01em',
      wide: '0',
      wider: '0.01em'
    },

    lineHeight: {
      tight: 1.2,
      normal: 1.5,
      relaxed: 1.6
    }
  },

  // 间距系统 (4px 网格)
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    '2xl': '32px',
    '3xl': '48px'
  },

  // 圆角系统
  borderRadius: {
    sm: '6px',
    md: '12px',
    lg: '16px',
    xl: '24px',
    pill: '999px'
  },

  // 阴影系统
  boxShadow: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.05)',
    md: '0 4px 6px rgba(0, 0, 0, 0.07), 0 1px 3px rgba(0, 0, 0, 0.1)',
    lg: '0 10px 15px rgba(0, 0, 0, 0.08), 0 4px 6px rgba(0, 0, 0, 0.1)',
    xl: '0 20px 25px rgba(0, 0, 0, 0.1), 0 8px 10px rgba(0, 0, 0, 0.15)',
    primary: '0 2px 8px rgba(237, 234, 70, 0.3)',
    primaryHover: '0 4px 12px rgba(237, 234, 70, 0.4)'
  },

  // 过渡动画
  transition: {
    fast: '150ms ease',
    base: '200ms ease',
    slow: '300ms ease',
    smooth: '300ms cubic-bezier(0.4, 0, 0.2, 1)'
  },

  // Z-index 层级
  zIndex: {
    base: 0,
    overlay: 10,
    dropdown: 100,
    sticky: 50,
    navbar: 1000,
    modal: 1100,
    toast: 1200
  }
};

// 组件样式预设
export const componentStyles = {
  // 导航栏 - 超透明毛玻璃效果
  navbar: {
    position: 'sticky' as const,
    top: 0,
    backdropFilter: 'blur(20px) saturate(180%)',
    WebkitBackdropFilter: 'blur(20px) saturate(180%)',
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    borderBottom: `1px solid ${designTokens.colors.neutral.border}`,
    padding: '16px 24px',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.1)',
    zIndex: designTokens.zIndex.navbar
  },

  // 卡片
  card: {
    backgroundColor: designTokens.colors.neutral.surface,
    borderRadius: designTokens.borderRadius.lg,
    boxShadow: designTokens.boxShadow.md,
    border: `1px solid ${designTokens.colors.neutral.border}`,
    transition: designTokens.transition.smooth,
    overflow: 'hidden',

    hover: {
      transform: 'translateY(-4px)',
      boxShadow: designTokens.boxShadow.xl
    }
  },

  // 主按钮
  button: {
    primary: {
      padding: '14px 28px',
      backgroundColor: designTokens.colors.primary.main,
      color: designTokens.colors.text.primary,
      borderRadius: designTokens.borderRadius.md,
      fontWeight: designTokens.typography.fontWeight.medium,
      fontSize: designTokens.typography.fontSize.body,
      boxShadow: designTokens.boxShadow.primary,
      border: 'none',
      cursor: 'pointer',
      transition: designTokens.transition.base,

      hover: {
        transform: 'translateY(-1px)',
        boxShadow: designTokens.boxShadow.primaryHover,
        backgroundColor: designTokens.colors.primary.hover
      },

      active: {
        transform: 'scale(0.96)'
      }
    },

    secondary: {
      padding: '14px 28px',
      backgroundColor: designTokens.colors.neutral.background,
      color: designTokens.colors.text.secondary,
      borderRadius: designTokens.borderRadius.md,
      fontWeight: designTokens.typography.fontWeight.medium,
      fontSize: designTokens.typography.fontSize.body,
      border: `1.5px solid ${designTokens.colors.neutral.border}`,
      cursor: 'pointer',
      transition: designTokens.transition.base,

      hover: {
        backgroundColor: '#F0F0F0',
        borderColor: designTokens.colors.neutral.borderHover
      }
    }
  },

  // 标签
  tag: {
    primary: {
      padding: '8px 16px',
      backgroundColor: designTokens.colors.primary.light,
      color: designTokens.colors.text.primary,
      borderRadius: designTokens.borderRadius.sm,
      fontSize: designTokens.typography.fontSize.small,
      fontWeight: designTokens.typography.fontWeight.semibold,
      letterSpacing: designTokens.typography.letterSpacing.wider,
      border: `1px solid rgba(237, 234, 70, 0.2)`,
      display: 'inline-flex',
      alignItems: 'center'
    },

    secondary: {
      padding: '8px 16px',
      backgroundColor: '#F0F0F0',
      color: designTokens.colors.text.secondary,
      borderRadius: designTokens.borderRadius.sm,
      fontSize: designTokens.typography.fontSize.small,
      fontWeight: designTokens.typography.fontWeight.regular,
      display: 'inline-flex',
      alignItems: 'center'
    }
  },

  // 输入框
  input: {
    padding: '12px 16px',
    fontSize: designTokens.typography.fontSize.body,
    borderRadius: designTokens.borderRadius.md,
    border: `1.5px solid ${designTokens.colors.neutral.border}`,
    backgroundColor: designTokens.colors.neutral.surface,
    transition: designTokens.transition.base,

    focus: {
      outline: 'none',
      borderColor: designTokens.colors.primary.main,
      boxShadow: `0 0 0 3px ${designTokens.colors.primary.light}`
    },

    placeholder: {
      color: designTokens.colors.text.tertiary
    }
  }
};

// 响应式断点
export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px'
};

// 动画关键帧
export const animations = {
  fadeInUp: `
    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `,

  fadeIn: `
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
  `,

  pulse: `
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }
  `
};

export default designTokens;
