import { ArknightsButton } from './arknights-button';

/**
 * Figma Code Connect Mapping for ArknightsButton
 *
 * This file connects the Figma design component to the React code component.
 * When the design changes in Figma, the mapping helps keep code in sync.
 *
 * Figma Component: https://figma.com/design/aa0FqVqQyd2RFHsDXmluBm
 *
 * Usage in Figma:
 * 1. Create button component with variants:
 *    - variant: primary | secondary | outline
 *    - size: sm | md | lg
 *    - disabled: true | false
 * 2. Add component properties for text content
 * 3. Use this file as reference for implementation
 */

export const figmaArknightsButtonConfig = {
  component: ArknightsButton,
  // TODO: Add actual Figma node URL after creating component in Figma
  figmaNodeUrl: 'https://figma.com/design/aa0FqVqQyd2RFHsDXmluBm?node-id=BUTTON',

  /**
   * Component variants mapping
   */
  variants: {
    primary: {
      background: 'var(--accent)',
      color: '#1A1A1A',
      padding: '12px 24px',
      borderRadius: 'var(--radius-control)',
      boxShadow: 'var(--shadow-1)',
      hover: {
        background: '#D97706',
        transform: 'translateY(-1px)',
        boxShadow: 'var(--shadow-2)'
      }
    },
    secondary: {
      background: 'var(--surface1)',
      color: 'var(--text1)',
      border: '1px solid var(--border)',
      padding: '12px 24px',
      borderRadius: 'var(--radius-control)',
      hover: {
        background: 'var(--surface2)',
        borderColor: 'var(--border-visible)'
      }
    },
    outline: {
      background: 'transparent',
      color: 'var(--text1)',
      border: '1px solid var(--border)',
      padding: '12px 24px',
      borderRadius: 'var(--radius-control)'
    }
  },

  /**
   * Size variants
   */
  sizes: {
    sm: {
      padding: '8px 16px',
      fontSize: '14px'
    },
    md: {
      padding: '12px 24px',
      fontSize: '15px'
    },
    lg: {
      padding: '16px 32px',
      fontSize: '16px'
    }
  }
};

/**
 * Design tokens used in this component
 */
export const arknightsButtonTokens = {
  colors: [
    '--accent',
    '--surface1',
    '--surface2',
    '--text1',
    '--border',
    '--border-visible'
  ],
  spacing: [
    '--space-sm',    // 8px
    '--space-md',    // 16px
    '--space-lg'     // 24px
  ],
  radii: [
    '--radius-control'  // 12px
  ],
  shadows: [
    '--shadow-1',
    '--shadow-2'
  ],
  motion: [
    '--duration-fast',   // 200ms
    '--ease-fast'        // ease-out
  ]
};

/**
 * Example implementation reference
 */
export const buttonImplementationExample = `
// Primary Button - Medium Size
<ArknightsButton variant="primary" size="md">
  创建新计划
</ArknightsButton>

// Secondary Button - Small Size
<ArknightsButton variant="secondary" size="sm">
  取消
</ArknightsButton>

// Disabled Button
<ArknightsButton variant="primary" size="md" disabled>
  禁用状态
</ArknightsButton>
`;

export default figmaArknightsButtonConfig;