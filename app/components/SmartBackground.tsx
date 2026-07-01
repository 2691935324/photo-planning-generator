'use client';

import { useEffect, useState } from 'react';

export function SmartBackground() {
  const [bgStyle, setBgStyle] = useState({});

  useEffect(() => {
    const updateBackground = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const aspectRatio = width / height;

      let bgSize = '100% 100%'; // 默认拉伸

      // 根据屏幕比例和尺寸调整背景
      if (aspectRatio > 1.5) {
        // 宽屏：使用cover，保持比例
        bgSize = 'cover';
      } else if (aspectRatio < 0.8) {
        // 竖屏：使用contain，完整显示
        bgSize = 'contain';
      } else {
        // 标准比例：拉伸填充
        bgSize = '100% 100%';
      }

      setBgStyle({
        backgroundSize: bgSize,
        backgroundPosition: 'center',
      });

      // 保存到localStorage以便调试
      if (typeof window !== 'undefined') {
        localStorage.setItem('bg-ratio', aspectRatio.toString());
        localStorage.setItem('bg-size', bgSize);
      }
    };

    // 初始设置
    updateBackground();

    // 监听窗口大小变化
    window.addEventListener('resize', updateBackground);

    return () => {
      window.removeEventListener('resize', updateBackground);
    };
  }, []);

  return (
    <>
      {/* 灰色底层 */}
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: '#C9C9C9',
        zIndex: -2
      }} />

      {/* SVG背景层 */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundImage: "url('/background.svg')",
          zIndex: -1,
          transition: 'background-size 0.3s ease',
          ...bgStyle
        }}
      />
    </>
  );
}
