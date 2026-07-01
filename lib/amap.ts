/**
 * 高德地图 JS API v1.4.15 动态加载器
 * 使用 callback 模式，更可靠
 */

let loadPromise: Promise<void> | null = null;
let callbackName = '';

export function getAmapKey(): string {
  return process.env.NEXT_PUBLIC_AMAP_KEY || '';
}

export function loadAmapSDK(key?: string): Promise<void> {
  const apiKey = key || getAmapKey();

  if (!apiKey) {
    return Promise.reject(new Error('请先配置高德地图 JS API Key（在 .env.local 中设置 NEXT_PUBLIC_AMAP_KEY）'));
  }

  // 已加载
  if (typeof window !== 'undefined' && (window as any).AMap && typeof (window as any).AMap.Map === 'function') {
    return Promise.resolve();
  }

  // 正在加载中
  if (loadPromise) return loadPromise;

  // 安全策略（高德新版 Key 必须配置安全密钥）
  if (typeof window !== 'undefined') {
    const securityCode = process.env.NEXT_PUBLIC_AMAP_SECURITY_CODE || '';
    (window as any)._AMapSecurityConfig = {
      securityJsCode: securityCode,
    };
  }

  // 生成唯一回调名
  callbackName = 'amap_init_' + Date.now();

  loadPromise = new Promise((resolve, reject) => {
    (window as any)[callbackName] = () => {
      const AMap = (window as any).AMap;
      if (AMap && typeof AMap.Map === 'function') {
        // v1.4.x 插件通过 URL 参数加载，回调触发时已就绪
        resolve();
      } else {
        // 有些浏览器下 AMap 可能需要多一个 tick
        setTimeout(() => {
          const retry = (window as any).AMap;
          if (retry && typeof retry.Map === 'function') {
            resolve();
          } else {
            reject(new Error('AMap SDK 初始化失败：请确认 Key 已开通「Web端(JS API)」服务'));
          }
        }, 200);
      }
      // 清理
      delete (window as any)[callbackName];
    };

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = `https://webapi.amap.com/maps?v=1.4.15&key=${apiKey}&plugin=AMap.Geocoder,AMap.Driving,AMap.Walking,AMap.Transfer&callback=${callbackName}`;
    script.async = true;

    script.onerror = () => {
      loadPromise = null;
      delete (window as any)[callbackName];
      reject(new Error('AMap SDK 网络加载失败，请检查网络连接'));
    };

    document.head.appendChild(script);
  });

  // 超时兜底
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => {
      delete (window as any)[callbackName];
      reject(new Error('AMap SDK 加载超时，请确认 API Key 有效且已开通「Web端(JS API)」'));
    }, 10000);
  });

  return Promise.race([loadPromise, timeout]);
}
