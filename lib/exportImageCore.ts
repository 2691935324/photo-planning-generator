import html2canvas from 'html2canvas';

/**
 * 核心图片生成功能
 * 这是导出图片的精简版本，只包含最核心的图片生成逻辑
 */

export async function exportAsImageCore(
  elementId: string,
  filename: string = 'photography-plan.jpg'
): Promise<void> {
  // 1. 获取要导出的DOM元素
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error('Element not found');
  }

  try {
    // 2. 克隆元素，避免影响原页面显示
    const clone = element.cloneNode(true) as HTMLElement;

    // 3. 设置导出专用样式
    Object.assign(clone.style, {
      position: 'absolute',
      left: '-9999px',  // 移出可视区域
      top: '0',
      width: '1200px',  // 固定导出宽度
      minHeight: '800px',
      background: '#f5f5f7',
      padding: '40px',
      boxSizing: 'border-box',
    });

    // 4. 移除不兼容的CSS效果
    const allElements = clone.querySelectorAll('*');
    allElements.forEach((el) => {
      const htmlEl = el as HTMLElement;
      htmlEl.style.backdropFilter = 'none';
      (htmlEl.style as any).webkitBackdropFilter = 'none';
    });

    // 5. 将克隆元素添加到页面
    document.body.appendChild(clone);

    // 6. 使用html2canvas生成图片
    const canvas = await html2canvas(clone, {
      scale: 3,              // 3倍分辨率，高清输出
      useCORS: true,         // 支持跨域图片
      backgroundColor: '#f5f5f7',
      logging: false,        // 关闭日志
      allowTaint: true,      // 允许跨域
      imageTimeout: 5000,    // 图片加载超时
      windowWidth: 1200,     // 窗口宽度
      windowHeight: 800,     // 窗口高度
    });

    // 7. 移除克隆元素
    document.body.removeChild(clone);

    // 8. 转换为JPEG并下载
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);  // 释放内存
      }
    }, 'image/jpeg', 0.95);  // JPEG格式，95%质量

  } catch (error) {
    console.error('Export failed:', error);
    throw error;
  }
}

/**
 * 带样式的图片生成功能
 * 在基础功能上添加自定义样式
 */
export async function exportAsImageStyled(
  elementId: string,
  filename: string = 'photography-plan.jpg',
  customStyles?: {
    width?: number;
    height?: number;
    background?: string;
    scale?: number;
    quality?: number;
  }
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error('Element not found');
  }

  const styles = {
    width: customStyles?.width || 1200,
    height: customStyles?.height || 800,
    background: customStyles?.background || '#f5f5f7',
    scale: customStyles?.scale || 3,
    quality: customStyles?.quality || 0.95,
  };

  try {
    const clone = element.cloneNode(true) as HTMLElement;

    Object.assign(clone.style, {
      position: 'absolute',
      left: '-9999px',
      top: '0',
      width: `${styles.width}px`,
      minHeight: `${styles.height}px`,
      background: styles.background,
      padding: '40px',
      boxSizing: 'border-box',
    });

    // 移除毛玻璃效果
    const allElements = clone.querySelectorAll('*');
    allElements.forEach((el) => {
      const htmlEl = el as HTMLElement;
      htmlEl.style.backdropFilter = 'none';
      (htmlEl.style as any).webkitBackdropFilter = 'none';
    });

    document.body.appendChild(clone);

    const canvas = await html2canvas(clone, {
      scale: styles.scale,
      useCORS: true,
      backgroundColor: styles.background,
      logging: false,
      allowTaint: true,
      imageTimeout: 5000,
      windowWidth: styles.width,
      windowHeight: styles.height,
    });

    document.body.removeChild(clone);

    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
      }
    }, 'image/jpeg', styles.quality);

  } catch (error) {
    console.error('Export failed:', error);
    throw error;
  }
}

/**
 * PNG格式导出（无损质量）
 */
export async function exportAsPNG(
  elementId: string,
  filename: string = 'photography-plan.png'
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error('Element not found');
  }

  try {
    const clone = element.cloneNode(true) as HTMLElement;

    Object.assign(clone.style, {
      position: 'absolute',
      left: '-9999px',
      top: '0',
      width: '1200px',
      minHeight: '800px',
      background: '#f5f5f7',
      padding: '40px',
      boxSizing: 'border-box',
    });

    const allElements = clone.querySelectorAll('*');
    allElements.forEach((el) => {
      const htmlEl = el as HTMLElement;
      htmlEl.style.backdropFilter = 'none';
      (htmlEl.style as any).webkitBackdropFilter = 'none';
    });

    document.body.appendChild(clone);

    const canvas = await html2canvas(clone, {
      scale: 3,
      useCORS: true,
      backgroundColor: '#f5f5f7',
      logging: false,
      allowTaint: true,
      imageTimeout: 5000,
      windowWidth: 1200,
      windowHeight: 800,
    });

    document.body.removeChild(clone);

    // PNG格式（无损）
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
      }
    }, 'image/png');

  } catch (error) {
    console.error('Export failed:', error);
    throw error;
  }
}

/**
 * 辅助函数：文件转Base64
 */
/**
 * 图片压缩配置
 */
const MAX_WIDTH = 1200;
const JPEG_QUALITY = 0.85;

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = src;
  });
}

export async function fileToBase64(file: File): Promise<string> {
  const dataUrl = await readFileAsDataURL(file);
  const img = await loadImage(dataUrl);

  const { naturalWidth, naturalHeight } = img;

  if (naturalWidth <= MAX_WIDTH) {
    if (file.type === 'image/svg+xml') return dataUrl;
  }

  let targetWidth = naturalWidth;
  let targetHeight = naturalHeight;
  if (naturalWidth > MAX_WIDTH) {
    targetWidth = MAX_WIDTH;
    targetHeight = Math.round((naturalHeight / naturalWidth) * MAX_WIDTH);
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建 Canvas 2D 上下文');

  canvas.width = targetWidth;
  canvas.height = targetHeight;
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}
