// 字体配置说明
/*
 * OPPO鸿蒙体 (inpin hongmengti_Noncommercial) 配置
 *
 * 由于这是商业字体，您有以下几种选择：
 *
 * 1. 使用Web字体服务（推荐）
 * 2. 下载字体文件到项目
 * 3. 使用系统替代字体
 */

// 方案1: 使用Google Fonts类似服务
// 如果有在线字体服务，在这里添加

// 方案2: 字体文件本地配置
// 将字体文件放在 public/fonts/ 目录下
// 字体文件名示例：
// - OPPO鸿蒙体-Regular.woff2
// - OPPO鸿蒙体-Medium.woff2

// 方案3: 使用相似的开源替代字体
import { Inter } from 'next/font/google'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const fontConfig = {
  // 主要字体
  primary: '"OPPO鸿蒙体", "inpin hongmengti_Noncommercial", sans-serif',
  // 替代字体（如果无法加载OPPO鸿蒙体）
  fallback: 'Inter, system-ui, -apple-system, sans-serif',
}

// 导出Next.js字体配置
export { inter }