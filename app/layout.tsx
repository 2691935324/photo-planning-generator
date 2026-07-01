import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';

export const metadata: Metadata = {
  title: '摄影前期策划方案生成器',
  description: '专业的摄影前期策划工具，轻松规划完美的拍摄方案',
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <head>
        <Script
          src="https://mcp.figma.com/mcp/html-to-design/capture.js"
          strategy="afterInteractive"
        />
      </head>
      <body style={{
        fontFamily: '"Helvetica Neue", "PingFang SC", "Microsoft YaHei", sans-serif',
        margin: 0,
        padding: 0,
        backgroundColor: '#ffffff',
        color: '#1a1a1a',
      }}>
        {children}
      </body>
    </html>
  );
}
