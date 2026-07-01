import { ArknightsCard } from './arknights-card';

/**
 * Figma Code Connect Mapping for ArknightsCard
 *
 * This file connects the Figma design component to the React code component.
 *
 * Figma Component: https://figma.com/design/aa0FqVqQyd2RFHsDXmluBm
 *
 * Card variants:
 * - default: Standard card with glass effect
 * - hero: Large featured card
 * - featured: Highlighted card for important content
 */

export const figmaArknightsCardConfig = {
  component: ArknightsCard,
  // TODO: Add actual Figma node URL after creating component in Figma
  figmaNodeUrl: 'https://figma.com/design/aa0FqVqQyd2RFHsDXmluBm?node-id=CARD',

  /**
   * Component variants
   */
  variants: {
    default: {
      background: 'rgba(255, 255, 255, 0.7)',
      backdropFilter: 'blur(20px)',
      border: '1px solid rgba(255, 255, 255, 0.2)',
      borderRadius: 'var(--radius-component)',  // 16px
      boxShadow: 'var(--shadow-2)',
      hover: {
        transform: 'translateY(-4px)',
        boxShadow: 'var(--shadow-3)'
      }
    },
    hero: {
      background: 'rgba(255, 255, 255, 0.9)',
      backdropFilter: 'blur(30px)',
      border: '1px solid rgba(255, 255, 255, 0.4)',
      borderRadius: 'var(--radius-container)',  // 24px
      boxShadow: 'var(--shadow-3)',
      padding: 'var(--space-2xl)'  // 48px
    },
    featured: {
      background: 'rgba(253, 244, 85, 0.1)',
      backdropFilter: 'blur(25px)',
      border: '2px solid var(--accent)',
      borderRadius: 'var(--radius-component)',  // 16px
      boxShadow: 'var(--shadow-glow)',
      hover: {
        transform: 'translateY(-6px)',
        boxShadow: '0 12px 32px rgba(245, 158, 11, 0.2)'
      }
    }
  },

  /**
   * Interactive behavior
   */
  interactive: {
    true: {
      cursor: 'pointer',
      transition: 'all var(--duration-normal) var(--ease-medium)'
    },
    false: {
      cursor: 'default'
    }
  }
};

/**
 * Design tokens used in this component
 */
export const arknightsCardTokens = {
  colors: [
    '--accent',
    '--surface1',
    '--border'
  ],
  spacing: [
    '--space-lg',     // 24px
    '--space-xl',     // 32px
    '--space-2xl'     // 48px
  ],
  radii: [
    '--radius-component',  // 16px
    '--radius-container'   // 24px
  ],
  shadows: [
    '--shadow-2',
    '--shadow-3',
    '--shadow-glow'
  ],
  motion: [
    '--duration-normal',  // 300ms
    '--ease-medium'       // ease-out
  ]
};

/**
 * Example implementation reference
 */
export const cardImplementationExample = `
// Default Card - Interactive
<ArknightsCard variant="default" interactive={true}>
  <div className="p-6">
    <h3>卡片标题</h3>
    <p>卡片内容</p>
  </div>
</ArknightsCard>

// Hero Card
<ArknightsCard variant="hero" interactive={true}>
  <div className="p-12">
    <h2>重要内容</h2>
    <p>这是一张英雄卡片</p>
  </div>
</ArknightsCard>

// Featured Card
<ArknightsCard variant="featured" interactive={true}>
  <div className="p-6">
    <span className="tag">特色</span>
    <h3>特色内容</h3>
  </div>
</ArknightsCard>

// Non-interactive Card
<ArknightsCard variant="default" interactive={false}>
  <div>静态内容</div>
</ArknightsCard>
`;

/**
 * Card content structure
 */
export const cardStructure = {
  thumbnail: {
    aspectRatio: '16:9',
    background: 'var(--surface2)',
    borderRadius: 'var(--radius-component) var(--radius-component) 0 0'
  },
  content: {
    padding: 'var(--space-lg)',  // 24px
    spacing: 'var(--space-md)'   // 16px
  },
  title: {
    fontSize: '18px',
    fontWeight: '600',
    color: 'var(--text1)',
    marginBottom: 'var(--space-md)'
  },
  metadata: {
    fontSize: '14px',
    color: 'var(--text2)',
    spacing: 'var(--space-sm)'
  }
};

export default figmaArknightsCardConfig;