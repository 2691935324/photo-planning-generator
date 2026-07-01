import { NextRequest, NextResponse } from 'next/server';

const AMAP_KEY = process.env.NEXT_PUBLIC_AMAP_KEY || '';

// 高德 POI 搜索 REST API 代理
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const keywords = searchParams.get('keywords');
  const city = searchParams.get('city') || '';
  const offset = searchParams.get('offset') || '8';
  const page = searchParams.get('page') || '1';

  if (!keywords) {
    return NextResponse.json({ status: 'error', message: '缺少搜索关键词' }, { status: 400 });
  }

  if (!AMAP_KEY) {
    return NextResponse.json({ status: 'error', message: '未配置高德 API Key' }, { status: 500 });
  }

  try {
    const url = new URL('https://restapi.amap.com/v3/place/text');
    url.searchParams.set('key', AMAP_KEY);
    url.searchParams.set('keywords', keywords);
    url.searchParams.set('offset', offset);
    url.searchParams.set('page', page);
    url.searchParams.set('extensions', 'all');
    if (city) url.searchParams.set('city', city);

    // 使用 Promise.race 实现超时，兼容所有 Node.js 版本
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(url.toString(), { signal: controller.signal });
    clearTimeout(timeoutId);

    const data = await res.json();

    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json(
      { status: 'error', message: err.message || '搜索请求失败' },
      { status: 500 }
    );
  }
}
