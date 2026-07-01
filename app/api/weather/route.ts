import { NextRequest, NextResponse } from 'next/server';

// 禁用路由级别缓存，确保每次请求都从和风天气实时获取最新数据
export const dynamic = 'force-dynamic';

const QWEATHER_API_KEY = process.env.QWEATHER_API_KEY!;
const QWEATHER_HOST = 'nt3yfrxah9.re.qweatherapi.com';

// 内置城市→LocationID 映射（摄影常用城市优先）
const CITY_MAP: Record<string, string> = {
  深圳: '101280601',
  北京: '101010100',
  上海: '101020100',
  广州: '101280101',
  成都: '101270101',
  杭州: '101210101',
  南京: '101190101',
  西安: '101110101',
  重庆: '101040100',
  武汉: '101200101',
  长沙: '101250101',
  厦门: '101230201',
  青岛: '101120201',
  大理: '101290201',
  丽江: '101291401',
  昆明: '101290101',
  三亚: '101310201',
  拉萨: '101140101',
  哈尔滨: '101050101',
  苏州: '101190401',
  桂林: '101300501',
  贵阳: '101260101',
  郑州: '101180101',
  济南: '101120101',
  天津: '101030100',
  珠海: '101280701',
  海口: '101310101',
  大连: '101070201',
  张家界: '101251101',
  九寨沟: '101271901',
  黄山: '101221001',
  北海: '101301301',
  敦煌: '101160801',
  呼伦贝尔: '101081000',
  香格里拉: '101291301',
  喀纳斯: '101131801',
  霞浦: '101230301',
  凤凰: '101251201',
  婺源: '101240301',
  涠洲岛: '101301310',
  额济纳旗: '101081207',
  林芝: '101140401',
  稻城: '101271703',
};

// Geo API 兜底查询
async function getLocationIdFromAPI(city: string): Promise<string | null> {
  try {
    const url = `https://${QWEATHER_HOST}/v2/city/lookup?location=${encodeURIComponent(city)}&key=${QWEATHER_API_KEY}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.code === '200' && data.location && data.location.length > 0) {
      return data.location[0].id;
    }
  } catch {}
  return null;
}

function getLocationId(city: string): string | null {
  // 1. 精确匹配
  if (CITY_MAP[city]) return CITY_MAP[city];
  // 2. 模糊匹配（去掉"市"后缀）
  const cleanCity = city.replace(/市$/, '');
  if (CITY_MAP[cleanCity]) return CITY_MAP[cleanCity];
  // 3. 遍历部分匹配
  for (const [key, id] of Object.entries(CITY_MAP)) {
    if (key.includes(cleanCity) || cleanCity.includes(key)) return id;
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const city = searchParams.get('city');
    const date = searchParams.get('date');

    if (!city) {
      return NextResponse.json({ error: '缺少城市参数' }, { status: 400 });
    }

    // 优先本地城市表，失败则尝试 Geo API
    let locationId = getLocationId(city);
    if (!locationId) {
      locationId = await getLocationIdFromAPI(city);
    }
    if (!locationId) {
      return NextResponse.json({ error: `未找到城市 "${city}" 的天气数据，请尝试其他城市名称` }, { status: 404 });
    }

    // 并行请求：当前天气 + 7日预报（禁用 Next.js 缓存，确保每次获取最新数据）
    const [nowRes, forecastRes] = await Promise.all([
      fetch(
        `https://${QWEATHER_HOST}/v7/weather/now?location=${locationId}&key=${QWEATHER_API_KEY}`,
        { signal: AbortSignal.timeout(8000), cache: 'no-store' }
      ),
      fetch(
        `https://${QWEATHER_HOST}/v7/weather/7d?location=${locationId}&key=${QWEATHER_API_KEY}`,
        { signal: AbortSignal.timeout(8000), cache: 'no-store' }
      ),
    ]);

    const nowData = await nowRes.json();
    const forecastData = await forecastRes.json();

    if (nowData.code !== '200') {
      return NextResponse.json({ error: '天气查询失败' }, { status: 500 });
    }

    // 和风天气图标码 → emoji / 描述
    const getWeatherIcon = (iconCode: string): string => {
      const m: Record<string, string> = {
        '100': '晴', '101': '多云', '102': '少云', '103': '多云', '104': '阴',
        '150': '晴', '151': '多云', '152': '少云', '153': '多云', '154': '阴',
        '300': '阵雨', '301': '阵雨', '302': '雷阵雨', '303': '雷阵雨',
        '304': '雷阵雨', '305': '小雨', '306': '中雨', '307': '大雨',
        '308': '大雨', '309': '暴雨', '310': '暴雨', '311': '暴雨', '312': '暴雨',
        '313': '雨夹雪', '314': '小雨', '315': '中雨', '316': '大雨', '317': '暴雨', '318': '暴雨',
        '400': '小雪', '401': '中雪', '402': '大雪', '403': '暴雪',
        '404': '雨夹雪', '405': '雨夹雪', '406': '雨夹雪', '407': '阵雪',
        '500': '雾', '501': '雾', '502': '霾', '503': '扬沙', '504': '沙尘暴',
      };
      return m[iconCode] || iconCode;
    };

    const now = nowData.now || {};
    const daily = forecastData.daily || [];

    const forecast = daily.map((d: any) => ({
      date: d.fxDate,
      tempMax: parseInt(d.tempMax),
      tempMin: parseInt(d.tempMin),
      description: d.textDay,
      icon: getWeatherIcon(d.iconDay),
      humidity: parseInt(d.humidity),
      windSpeed: d.windScaleDay + '级',
      windDir: d.windDirDay,
      sunrise: d.sunrise || '',
      sunset: d.sunset || '',
    }));

    return NextResponse.json({
      city,
      locationId,
      current: {
        temp: parseInt(now.temp),
        feelsLike: parseInt(now.feelsLike),
        description: now.text,
        icon: getWeatherIcon(now.icon),
        humidity: parseInt(now.humidity),
        windSpeed: now.windScale + '级',
        windDir: now.windDir,
        visibility: now.vis + 'km',
      },
      forecast,
      targetDay: date ? forecast.find((f: any) => f.date === date) || null : null,
    });
  } catch (error: any) {
    console.error('Weather API error:', error);
    return NextResponse.json({ error: error.message || '天气查询失败' }, { status: 500 });
  }
}
