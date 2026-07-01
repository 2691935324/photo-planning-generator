import { NextRequest, NextResponse } from 'next/server';

const AMAP_API_KEY = process.env.AMAP_API_KEY;

interface GeoResult {
  formatted_address: string;
  location: string; // "lng,lat"
}

interface RouteStep {
  instruction: string;
  road?: string;
  distance?: string;
}

export async function GET(request: NextRequest) {
  try {
    if (!AMAP_API_KEY || AMAP_API_KEY.startsWith('你的')) {
      return NextResponse.json(
        { error: '请先配置高德地图 API Key（在 .env.local 中设置 AMAP_API_KEY）' },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const origin = searchParams.get('origin');
    const destination = searchParams.get('destination');
    const mode = (searchParams.get('mode') || 'driving') as 'driving' | 'walking' | 'transit';

    if (!origin || !destination) {
      return NextResponse.json({ error: '缺少起点或终点参数' }, { status: 400 });
    }

    // 地理编码：起点
    const geoOriginRes = await fetch(
      `https://restapi.amap.com/v3/geocode/geo?address=${encodeURIComponent(origin)}&key=${AMAP_API_KEY}`,
      { signal: AbortSignal.timeout(8000) }
    );
    const geoOrigin = await geoOriginRes.json();

    // 地理编码：终点
    const geoDestRes = await fetch(
      `https://restapi.amap.com/v3/geocode/geo?address=${encodeURIComponent(destination)}&key=${AMAP_API_KEY}`,
      { signal: AbortSignal.timeout(8000) }
    );
    const geoDest = await geoDestRes.json();

    const originGeo = geoOrigin.geocodes?.[0] as GeoResult | undefined;
    const destGeo = geoDest.geocodes?.[0] as GeoResult | undefined;

    if (!originGeo || !destGeo) {
      return NextResponse.json(
        { error: `地址解析失败：${!originGeo ? '起点' : ''}${!originGeo && !destGeo ? '、' : ''}${!destGeo ? '终点' : ''}未找到，请提供更详细的地址` },
        { status: 400 }
      );
    }

    // 路线规划
    const modeMap: Record<string, string> = {
      driving: 'driving',
      walking: 'walking',
      transit: 'transit/integrated',
    };
    const routeUrl = `https://restapi.amap.com/v3/direction/${modeMap[mode] || 'driving'}?origin=${originGeo.location}&destination=${destGeo.location}&key=${AMAP_API_KEY}`;

    const routeRes = await fetch(routeUrl, { signal: AbortSignal.timeout(10000) });
    const routeData = await routeRes.json();

    if (routeData.status !== '1') {
      return NextResponse.json({ error: `路线规划失败：${routeData.info || '未知错误'}` }, { status: 500 });
    }

    // 解析路线
    const path = routeData.route?.paths?.[0];
    if (!path) {
      return NextResponse.json({ error: '未找到可行路线' }, { status: 500 });
    }

    const distance = path.distance
      ? (parseInt(path.distance) >= 1000
          ? (parseInt(path.distance) / 1000).toFixed(1) + '公里'
          : parseInt(path.distance) + '米')
      : '未知';
    const duration = path.duration
      ? (parseInt(path.duration) >= 60
          ? Math.round(parseInt(path.duration) / 60) + '分钟'
          : parseInt(path.duration) + '秒')
      : '未知';
    const steps: string[] = (path.steps || [])
      .map((s: RouteStep) => s.instruction || s.road || '')
      .filter(Boolean)
      .slice(0, 6);

    return NextResponse.json({
      origin: originGeo.formatted_address,
      destination: destGeo.formatted_address,
      distance,
      duration,
      steps,
      mode,
    });
  } catch (error: any) {
    if (error.name === 'AbortError' || error.name === 'TimeoutError') {
      return NextResponse.json({ error: '路线规划超时，请稍后重试' }, { status: 504 });
    }
    console.error('Route API error:', error);
    return NextResponse.json({ error: error.message || '路线规划服务异常' }, { status: 500 });
  }
}
