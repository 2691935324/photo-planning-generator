'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Bus, Car, Footprints, ChevronDown, ChevronUp, Loader2, Map } from 'lucide-react';

// 结构化步骤类型（取代纯文本 emoji）
type TransitStepType = 'walk' | 'enter' | 'ride' | 'exit';

interface TransitStep {
  type: TransitStepType;
  label: string;           // 主文字
  sub?: string;            // 副文字（灰色小字）
  distance?: string;       // 步行距离
  lineName?: string;       // 线路名（短名）
  lineFull?: string;       // 线路全名
  lineType?: string;       // 地铁/公交
  stationFrom?: string;
  stationTo?: string;
  stops?: number;          // 乘坐站数
  entrance?: string;       // 进站口
  exit?: string;           // 出站口
}

interface RouteInfo {
  distance: string;
  duration: string;
  mode: string;
  steps: string[];           // 驾车/步行用
  transitSteps?: TransitStep[]; // 公交/地铁用
}

interface Coords {
  lng: number;
  lat: number;
}

interface RoutePlannerProps {
  from: string;
  to: string;
  index: number;
}

type TransportMode = 'transit' | 'driving' | 'walking';

const modeLabels: Record<TransportMode, { label: string; icon: typeof Bus }> = {
  transit: { label: '公交/地铁', icon: Bus },
  driving: { label: '驾车', icon: Car },
  walking: { label: '步行', icon: Footprints },
};

const modeColors: Record<TransportMode, string> = {
  driving: '#2563EB',
  walking: '#16A34A',
  transit: '#E11D48',
};

const color = { accent: '#222', muted: '#999', border: '#e0e0e0', bg: '#fafafa' };

// 全局：只加载一次插件
let pluginsReady = false;
let pluginsPromise: Promise<void> | null = null;

function ensurePlugins(): Promise<void> {
  if (pluginsReady) return Promise.resolve();
  if (pluginsPromise) return pluginsPromise;

  pluginsPromise = new Promise<void>((resolve) => {
    const AMap = (window as any).AMap;
    if (!AMap) { resolve(); return; }

    const needed = ['Driving', 'Walking', 'Transfer'].filter(
      (n) => typeof AMap[n] !== 'function'
    );

    if (needed.length === 0) {
      pluginsReady = true;
      resolve();
      return;
    }

    const check = () => {
      const stillMissing = needed.filter((n) => typeof AMap[n] !== 'function');
      if (stillMissing.length === 0) {
        pluginsReady = true;
        resolve();
      } else {
        AMap.plugin(stillMissing.map((n) => `AMap.${n}`), () => {
          pluginsReady = true;
          resolve();
        });
      }
    };

    setTimeout(check, 300);
  });

  return pluginsPromise;
}

// ========== 路径坐标提取函数 ==========

function extractDrivingPath(result: any): [number, number][] {
  const path: [number, number][] = [];
  const route = result?.routes?.[0];
  if (!route?.steps) return path;

  for (const step of route.steps) {
    const stepPath = step.path;
    if (Array.isArray(stepPath)) {
      for (const p of stepPath) {
        const lng = typeof p?.lng === 'function' ? p.lng() : p?.lng;
        const lat = typeof p?.lat === 'function' ? p.lat() : p?.lat;
        if (lng != null && lat != null) path.push([lng, lat]);
      }
    }
  }
  return path;
}

function extractWalkingPath(result: any): [number, number][] {
  return extractDrivingPath(result); // Walking 结构相同
}

function extractTransitPath(
  result: any,
  fromLngLat: any,
  toLngLat: any
): [number, number][] {
  const path: [number, number][] = [];

  // result 兼容：plans 数组 or result 本身就是数组
  const plans: any[] = result?.plans || (Array.isArray(result) ? result : []) || [];
  if (plans.length === 0) return path;

  const plan = plans[0];

  // 起点
  if (fromLngLat) {
    path.push([
      typeof fromLngLat.lng === 'function' ? fromLngLat.lng() : fromLngLat.lng,
      typeof fromLngLat.lat === 'function' ? fromLngLat.lat() : fromLngLat.lat,
    ]);
  }

  if (plan.segments) {
    for (const seg of plan.segments) {
      // 步行段 — 提取 step.path
      if (seg.walking?.steps) {
        for (const step of seg.walking.steps) {
          const stepPath = step.path;
          if (Array.isArray(stepPath)) {
            for (const p of stepPath) {
              const lng = typeof p?.lng === 'function' ? p.lng() : p?.lng;
              const lat = typeof p?.lat === 'function' ? p.lat() : p?.lat;
              if (lng != null && lat != null) path.push([lng, lat]);
            }
          }
        }
      }

      // 公交段 — 用站点坐标连接
      if (seg.transit) {
        const onLoc = seg.transit.on_station?.location || seg.transit.start?.location;
        const offLoc = seg.transit.off_station?.location || seg.transit.end?.location;
        if (onLoc) {
          const lng = typeof onLoc.lng === 'function' ? onLoc.lng() : onLoc.lng;
          const lat = typeof onLoc.lat === 'function' ? onLoc.lat() : onLoc.lat;
          if (lng != null && lat != null) path.push([lng, lat]);
        }
        if (offLoc) {
          const lng = typeof offLoc.lng === 'function' ? offLoc.lng() : offLoc.lng;
          const lat = typeof offLoc.lat === 'function' ? offLoc.lat() : offLoc.lat;
          if (lng != null && lat != null) path.push([lng, lat]);
        }
      }
    }
  }

  // 终点
  if (toLngLat) {
    const last = path[path.length - 1] || [];
    const endLng = typeof toLngLat.lng === 'function' ? toLngLat.lng() : toLngLat.lng;
    const endLat = typeof toLngLat.lat === 'function' ? toLngLat.lat() : toLngLat.lat;
    if (endLng !== last[0] || endLat !== last[1]) {
      path.push([endLng, endLat]);
    }
  }

  return path;
}

// ========== 地图渲染 ==========

function renderRouteOnMap(
  map: any,
  AMap: any,
  path: [number, number][],
  mode: TransportMode,
  startCoords: { lng: number; lat: number },
  endCoords: { lng: number; lat: number }
) {
  map.clearMap();

  if (path.length < 2) {
    // 至少画起终点
    path = [
      [startCoords.lng, startCoords.lat],
      [endCoords.lng, endCoords.lat],
    ];
  }

  const routeColor = modeColors[mode];

  // 路线
  const polyline = new AMap.Polyline({
    path,
    strokeColor: routeColor,
    strokeWeight: 5,
    strokeOpacity: 0.8,
    strokeStyle: 'solid',
    lineJoin: 'round',
  });
  map.add(polyline);

  // 起点 marker（绿色圆点 + 文字）
  const startMarker = new AMap.Marker({
    position: new AMap.LngLat(path[0][0], path[0][1]),
    content: `<div style="
      display:flex;align-items:center;justify-content:center;
      width:22px;height:22px;border-radius:50%;
      background:#16A34A;color:#fff;font-size:10px;font-weight:700;
      box-shadow:0 1px 4px rgba(0,0,0,0.3);line-height:1;
    ">起</div>`,
    offset: new AMap.Pixel(-11, -11),
    zIndex: 100,
  });
  map.add(startMarker);

  // 终点 marker（红色圆点 + 文字）
  const endMarker = new AMap.Marker({
    position: new AMap.LngLat(path[path.length - 1][0], path[path.length - 1][1]),
    content: `<div style="
      display:flex;align-items:center;justify-content:center;
      width:22px;height:22px;border-radius:50%;
      background:#E11D48;color:#fff;font-size:10px;font-weight:700;
      box-shadow:0 1px 4px rgba(0,0,0,0.3);line-height:1;
    ">终</div>`,
    offset: new AMap.Pixel(-11, -11),
    zIndex: 100,
  });
  map.add(endMarker);

  // 自适应视野（v1.4.x 兼容写法）
  try {
    map.setFitView();
  } catch (_) {
    // fallback: 手动设置 center + zoom
    map.setCenter(new AMap.LngLat(
      (path[0][0] + path[path.length - 1][0]) / 2,
      (path[0][1] + path[path.length - 1][1]) / 2
    ));
    map.setZoom(13);
  }
}

// ========== 公交步骤构建 ==========

function getTransitTypeLabel(type: number | undefined): string {
  if (type == null) return '';
  const labels: Record<number, string> = {
    0: '公交', 1: '地铁', 2: '轻轨', 3: '有轨电车',
    4: '无轨电车', 5: '旅游专线', 6: '机场大巴',
    7: '社区专车', 8: '磁悬浮', 9: '轮渡', 10: '索道',
  };
  return labels[type] || '';
}

// 提取干净的线路短名（去掉括号里的起终点信息）
function cleanLineName(raw: string): { short: string; full: string } {
  const full = raw || '';
  // "地铁4号线(龙华线)(福田口岸--牛湖)" → short: "4号线(龙华线)"
  // "公交M123路" → short: "M123路"
  const short = full
    .replace(/\([^)]*--[^)]*\)/g, '')   // 去掉 "(福田口岸--牛湖)"
    .replace(/^地铁/, '')                 // 去掉前缀"地铁"
    .trim();
  return { short: short || full, full };
}

// 提取步行路段路名
function getRoadNames(walking: any): string {
  if (!walking?.steps) return '';
  const names = walking.steps
    .map((s: any) => s.road || '')
    .filter(Boolean)
    .filter((r: string, idx: number, arr: string[]) => arr.indexOf(r) === idx)
    .slice(0, 2);
  return names.join('、');
}

function buildTransitSteps(plan: any): TransitStep[] {
  const steps: TransitStep[] = [];
  if (!plan.segments) return steps;

  for (let i = 0; i < plan.segments.length; i++) {
    const seg = plan.segments[i];
    const isTransit = seg.transit_mode === 'BUS' || seg.transit_mode === 'SUBWAY'
      || seg.transit_mode === 'METRO_RAIL' || seg.transit_mode === 'RAILWAY';

    if (isTransit && seg.transit) {
      const t = seg.transit;
      const lines = t.lines?.[0] || {};
      const lineType = getTransitTypeLabel(lines.type);
      const { short, full } = cleanLineName(lines.name || t.name || '');

      const onStation = typeof t.on_station === 'string'
        ? t.on_station : t.on_station?.name || '';
      const offStation = typeof t.off_station === 'string'
        ? t.off_station : t.off_station?.name || '';
      const entrance = t.entrance?.name || '';
      const exit = t.exit?.name || '';
      const viaNum = typeof t.via_num === 'number' ? t.via_num : 0;
      const rideStops = viaNum + 1;

      // 进站
      if (entrance) {
        steps.push({
          type: 'enter',
          label: `${entrance} 进站`,
          sub: onStation,
          entrance,
        });
      }

      // 乘车
      steps.push({
        type: 'ride',
        label: short,
        sub: lineType || undefined,
        lineName: short,
        lineFull: full,
        lineType: lineType || undefined,
        stationFrom: onStation,
        stationTo: offStation,
        stops: rideStops,
        entrance,
        exit,
      });

      // 出站
      if (exit) {
        steps.push({
          type: 'exit',
          label: `${exit} 出站`,
          sub: offStation,
          exit,
        });
      }
    } else if (seg.walking) {
      const w = seg.walking;
      const dist = formatDistance(w.distance || 0);
      const roads = getRoadNames(w);
      const nextSeg = plan.segments[i + 1];
      const nextIsTransit = nextSeg && (
        nextSeg.transit_mode === 'BUS' || nextSeg.transit_mode === 'SUBWAY'
        || nextSeg.transit_mode === 'METRO_RAIL'
      );

      if (nextIsTransit) {
        const nextStation = typeof nextSeg.transit?.on_station === 'string'
          ? nextSeg.transit.on_station
          : nextSeg.transit?.on_station?.name || '';
        const nextEnt = nextSeg.transit?.entrance?.name || '';
        const target = [nextStation, nextEnt].filter(Boolean).join(' ');
        steps.push({
          type: 'walk',
          label: `步行 ${dist}`,
          sub: [target ? `到 ${target}` : '', roads ? `沿 ${roads}` : ''].filter(Boolean).join(' · '),
          distance: dist,
        });
      } else {
        steps.push({
          type: 'walk',
          label: `步行 ${dist}`,
          sub: (roads ? `沿 ${roads} ` : '') + '到达目的地',
          distance: dist,
        });
      }
    }
  }

  return steps;
}

// ========== 主组件 ==========

export default function RoutePlanner({ from, to, index }: RoutePlannerProps) {
  const [routes, setRoutes] = useState<Record<string, RouteInfo>>({});
  const [activeMode, setActiveMode] = useState<TransportMode>('transit');
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showMap, setShowMap] = useState(false);

  const calculatingRef = useRef(false);
  const prevAddrRef = useRef({ from: '', to: '' });
  const rawResultsRef = useRef<Record<string, any>>({});
  const fromLngLatRef = useRef<any>(null);
  const toLngLatRef = useRef<any>(null);
  const fromCoordsRef = useRef({ lng: 0, lat: 0 });
  const toCoordsRef = useRef({ lng: 0, lat: 0 });

  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInitRef = useRef(false);

  // 初始化 / 更新地图
  const updateMap = useCallback(() => {
    const AMap = (window as any).AMap;
    if (!AMap || !mapContainerRef.current) return;

    const rawResult = rawResultsRef.current[activeMode];
    if (!rawResult) return;

    const fromLL = fromLngLatRef.current;
    const toLL = toLngLatRef.current;
    const fromC = fromCoordsRef.current;
    const toC = toCoordsRef.current;

    let path: [number, number][] = [];

    if (activeMode === 'driving') {
      path = extractDrivingPath(rawResult);
    } else if (activeMode === 'walking') {
      path = extractWalkingPath(rawResult);
    } else if (activeMode === 'transit') {
      path = extractTransitPath(rawResult, fromLL, toLL);
    }

    // 如果提取不到足够坐标，用起终点兜底
    if (path.length < 2) {
      path = [[fromC.lng, fromC.lat], [toC.lng, toC.lat]];
    }

    // 初始化地图（仅一次）
    if (!mapRef.current) {
      const center = new AMap.LngLat(
        (path[0][0] + path[path.length - 1][0]) / 2,
        (path[0][1] + path[path.length - 1][1]) / 2
      );
      mapRef.current = new AMap.Map(mapContainerRef.current, {
        zoom: 13,
        center,
        resizeEnable: true,
        dragEnable: true,
        scrollWheel: true,
        doubleClickZoom: true,
        touchZoom: true,
        zoomEnable: true,
      });
      mapInitRef.current = true;
    }

    renderRouteOnMap(mapRef.current, AMap, path, activeMode, fromC, toC);
  }, [activeMode]);

  // 当 routes 或 activeMode 变化时更新地图
  useEffect(() => {
    if (!showMap) return;
    // 等 DOM 就绪
    const timer = setTimeout(() => updateMap(), 100);
    return () => clearTimeout(timer);
  }, [routes, activeMode, showMap, updateMap]);

  // 清理地图
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.destroy();
        mapRef.current = null;
        mapInitRef.current = false;
      }
    };
  }, []);

  const calculateRoute = useCallback(async (fromAddr: string, toAddr: string) => {
    if (!fromAddr.trim() || !toAddr.trim()) return;
    if (calculatingRef.current) return;
    if (fromAddr === prevAddrRef.current.from && toAddr === prevAddrRef.current.to) return;

    prevAddrRef.current = { from: fromAddr, to: toAddr };
    calculatingRef.current = true;
    setLoading(true);

    try {
      const AMap = (window as any).AMap;
      if (!AMap) return;

      await ensurePlugins();

      let fromLngLat: any, toLngLat: any;
      let cityName = '';
      try {
        const [fc, tc] = await Promise.all([
          geocode(AMap, fromAddr),
          geocode(AMap, toAddr),
        ]);
        fromLngLat = new AMap.LngLat(fc.coords.lng, fc.coords.lat);
        toLngLat = new AMap.LngLat(tc.coords.lng, tc.coords.lat);
        cityName = fc.city || tc.city || '';

        // 保存原始坐标
        fromLngLatRef.current = fromLngLat;
        toLngLatRef.current = toLngLat;
        fromCoordsRef.current = { lng: fc.coords.lng, lat: fc.coords.lat };
        toCoordsRef.current = { lng: tc.coords.lng, lat: tc.coords.lat };
      } catch (geoErr: any) {
        console.error('[RoutePlanner] Geocode failed:', geoErr.message);
        return;
      }

      const newRoutes: Record<string, RouteInfo> = {};
      const newRawResults: Record<string, any> = {};

      // 驾车
      if (typeof AMap.Driving === 'function') {
        try {
          await new Promise<void>((resolve) => {
            const driving = new AMap.Driving({ policy: 0 });
            driving.search(fromLngLat, toLngLat, (status: string, result: any) => {
              if (status === 'complete' && result.routes?.length > 0) {
                const r = result.routes[0];
                const steps: string[] = [];
                if (r.steps) {
                  r.steps.forEach((s: any) => steps.push(s.instruction || ''));
                }
                newRoutes.driving = {
                  distance: formatDistance(r.distance || 0),
                  duration: formatDuration(r.time || 0),
                  mode: 'driving',
                  steps,
                };
                newRawResults.driving = result;
              }
              resolve();
            });
          });
        } catch (e: any) {
          console.error('[RoutePlanner] Driving error:', e);
        }
      }

      // 步行
      if (typeof AMap.Walking === 'function') {
        try {
          await new Promise<void>((resolve) => {
            const walking = new AMap.Walking({});
            walking.search(fromLngLat, toLngLat, (status: string, result: any) => {
              if (status === 'complete' && result.routes?.length > 0) {
                const r = result.routes[0];
                const steps: string[] = [];
                if (r.steps) {
                  r.steps.forEach((s: any) => steps.push(s.instruction || ''));
                }
                newRoutes.walking = {
                  distance: formatDistance(r.distance || 0),
                  duration: formatDuration(r.time || 0),
                  mode: 'walking',
                  steps,
                };
                newRawResults.walking = result;
              }
              resolve();
            });
          });
        } catch (e: any) {
          console.error('[RoutePlanner] Walking error:', e);
        }
      }

      // 公交/地铁
      if (typeof AMap.Transfer === 'function') {
        try {
          await new Promise<void>((resolve) => {
            const transfer = new AMap.Transfer({ city: cityName || '全国', policy: 0 });
            transfer.search(fromLngLat, toLngLat, (status: string, result: any) => {
              const plans: any[] = result?.plans
                || (Array.isArray(result) ? result : [])
                || [];

              if (plans.length > 0) {
                const plan = plans[0];
                console.log('[RoutePlanner] Raw transit plan:', JSON.parse(JSON.stringify({
                  segments: plan.segments?.map((seg: any) => ({
                    transit_mode: seg.transit_mode,
                    hasTransit: !!seg.transit,
                    transitKeys: seg.transit ? Object.keys(seg.transit) : [],
                    transitLines: seg.transit?.lines?.map((l: any) => Object.keys(l)),
                    entranceKeys: seg.transit?.entrance ? Object.keys(seg.transit.entrance) : null,
                    exitKeys: seg.transit?.exit ? Object.keys(seg.transit.exit) : null,
                    via_num: seg.transit?.via_num,
                    via_stops_len: seg.transit?.via_stops?.length,
                    walkingSteps: seg.walking?.steps?.length,
                  })),
                })));
                const transitSteps = buildTransitSteps(plan);
                newRoutes.transit = {
                  distance: formatDistance(plan.distance || 0),
                  duration: formatDuration(plan.time || 0),
                  mode: 'transit',
                  steps: [],
                  transitSteps,
                };
                // 存储原始结果用于地图路径提取
                newRawResults.transit = result;
              }
              resolve();
            });
          });
        } catch (e: any) {
          console.error('[RoutePlanner] Transit error:', e);
        }
      }

      rawResultsRef.current = newRawResults;
      setRoutes(newRoutes);

      if (newRoutes.transit) {
        setActiveMode('transit');
      } else if (newRoutes.driving) {
        setActiveMode('driving');
      } else if (newRoutes.walking) {
        setActiveMode('walking');
      }

    } finally {
      setLoading(false);
      calculatingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (from.trim() && to.trim()) {
        calculateRoute(from, to);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [from, to, calculateRoute]);

  const activeRoute = routes[activeMode];

  if (!from.trim() || !to.trim()) return null;

  return (
    <div style={{
      borderLeft: `2px dashed ${color.border}`,
      marginLeft: '11px',
      paddingLeft: '20px',
      paddingTop: '10px',
      paddingBottom: '10px',
    }}>
      {/* 顶部：标题 + 模式按钮 */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '6px',
        marginBottom: loading || activeRoute ? '8px' : '0',
      }}>
        <span style={{
          fontSize: '10px',
          fontWeight: '700',
          color: color.muted,
          fontFamily: '"Courier New", monospace',
          letterSpacing: '0.06em',
        }}>
          STOP {index} → STOP {index + 1}
        </span>

        <div style={{ display: 'flex', gap: '4px' }}>
          {(Object.keys(modeLabels) as TransportMode[]).map((m) => {
            const hasRoute = !!routes[m];
            const Icon = modeLabels[m].icon;
            return (
              <button
                key={m}
                type="button"
                onClick={() => hasRoute && setActiveMode(m)}
                title={modeLabels[m].label}
                disabled={!hasRoute}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  padding: '2px 8px',
                  fontSize: '11px',
                  borderRadius: '3px',
                  border: `1px solid ${activeMode === m ? color.accent : color.border}`,
                  backgroundColor: activeMode === m ? color.accent : 'transparent',
                  color: activeMode === m ? '#fff' : hasRoute ? color.muted : '#ccc',
                  cursor: hasRoute ? 'pointer' : 'default',
                  opacity: hasRoute ? 1 : 0.4,
                  transition: 'all 0.15s',
                }}
              >
                <Icon style={{ width: '12px', height: '12px' }} />
                {modeLabels[m].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 加载 */}
      {loading && !activeRoute && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: color.muted }}>
          <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} />
          正在计算路线...
        </div>
      )}

      {/* 路线详情 */}
      {activeRoute && (
        <div>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              width: '100%',
              padding: '6px 10px',
              backgroundColor: color.bg,
              border: `1px solid ${color.border}`,
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px',
              color: color.accent,
              textAlign: 'left' as const,
            }}
          >
            <span style={{ fontWeight: '700' }}>{modeLabels[activeMode].label}</span>
            <span style={{ color: color.muted }}>{activeRoute.duration}</span>
            <span style={{ color: color.muted }}>{activeRoute.distance}</span>
            <span style={{ marginLeft: 'auto' }}>
              {expanded
                ? <ChevronUp style={{ width: '14px', height: '14px' }} />
                : <ChevronDown style={{ width: '14px', height: '14px' }} />
              }
            </span>
          </button>

          {expanded && (
            <div>
              {/* 展开地图按钮 */}
              <button
                type="button"
                onClick={() => setShowMap(!showMap)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  marginTop: '6px',
                  padding: '3px 10px',
                  fontSize: '11px',
                  borderRadius: '3px',
                  border: `1px solid ${showMap ? modeColors[activeMode] : color.border}`,
                  backgroundColor: showMap ? '#fff' : 'transparent',
                  color: showMap ? modeColors[activeMode] : color.muted,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                <Map style={{ width: '13px', height: '13px' }} />
                {showMap ? '隐藏路线图' : '查看路线图'}
              </button>

              {/* 路线图 */}
              {showMap && (
                <div
                  ref={mapContainerRef}
                  style={{
                    marginTop: '6px',
                    width: '100%',
                    height: '200px',
                    borderRadius: '6px',
                    border: `1px solid ${color.border}`,
                    overflow: 'hidden',
                    backgroundColor: '#f5f5f5',
                  }}
                />
              )}

              {/* 步骤详情 */}
              {activeMode === 'transit' && activeRoute.transitSteps && activeRoute.transitSteps.length > 0 && (
                <div style={{
                  marginTop: '6px',
                  padding: '10px 0',
                  fontSize: '12px',
                  color: '#333',
                }}>
                  {activeRoute.transitSteps.map((step, i) => {
                    const isLast = i === activeRoute.transitSteps!.length - 1;
                    const isWalk = step.type === 'walk';
                    const isRide = step.type === 'ride';
                    const dotColor = isWalk ? '#22c55e' : '#ef4444';
                    const dotSize = isRide ? '10px' : '8px';

                    return (
                      <div key={i} style={{ display: 'flex', alignItems: 'flex-start', minHeight: '28px' }}>
                        {/* 时间轴左侧 */}
                        <div style={{
                          width: '24px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          flexShrink: 0,
                          paddingTop: isRide ? '3px' : '5px',
                        }}>
                          {/* 圆点 */}
                          <div style={{
                            width: dotSize,
                            height: dotSize,
                            borderRadius: '50%',
                            backgroundColor: dotColor,
                            flexShrink: 0,
                            border: isRide ? `2px solid #dc2626` : 'none',
                          }} />
                          {/* 连接线 */}
                          {!isLast && (
                            <div style={{
                              width: '1px',
                              flex: 1,
                              minHeight: '12px',
                              backgroundColor: '#e5e5e5',
                              marginTop: '2px',
                            }} />
                          )}
                        </div>

                        {/* 内容 */}
                        <div style={{
                          flex: 1,
                          paddingBottom: isLast ? '0' : '6px',
                          paddingLeft: '6px',
                        }}>
                          {isRide ? (
                            /* 乘车卡片 */
                            <div style={{
                              backgroundColor: '#fef2f2',
                              border: '1px solid #fecaca',
                              borderRadius: '5px',
                              padding: '6px 10px',
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                                <span style={{
                                  fontWeight: '600',
                                  fontSize: '12px',
                                  color: '#dc2626',
                                }}>
                                  {step.lineName}
                                </span>
                                {step.lineType && (
                                  <span style={{
                                    fontSize: '10px',
                                    backgroundColor: '#fee2e2',
                                    color: '#b91c1c',
                                    padding: '1px 5px',
                                    borderRadius: '3px',
                                  }}>
                                    {step.lineType}
                                  </span>
                                )}
                              </div>
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '11px',
                                color: '#666',
                              }}>
                                <span>{step.stationFrom}</span>
                                <span style={{ color: '#ccc' }}>→</span>
                                <span>{step.stationTo}</span>
                                {step.stops != null && step.stops > 0 && (
                                  <span style={{ color: '#999', fontSize: '10px' }}>
                                    · {step.stops}站
                                  </span>
                                )}
                              </div>
                            </div>
                          ) : (
                            /* 步行 / 进出站 */
                            <div>
                              <span style={{
                                fontWeight: '500',
                                color: isWalk ? '#333' : '#555',
                              }}>
                                {step.label}
                              </span>
                              {step.sub && (
                                <span style={{
                                  fontSize: '10px',
                                  color: '#999',
                                  marginLeft: '6px',
                                }}>
                                  {step.sub}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 驾车/步行步骤详情 */}
              {activeMode !== 'transit' && activeRoute.steps.length > 0 && (
                <div style={{
                  marginTop: '6px',
                  padding: '8px 12px',
                  backgroundColor: '#fdfdfd',
                  border: '1px solid #eee',
                  borderRadius: '4px',
                  fontSize: '11px',
                  color: '#555',
                  lineHeight: '1.8',
                }}>
                  {activeRoute.steps.map((step, i) => (
                    <div key={i} style={{ display: 'flex', gap: '6px', marginBottom: i < activeRoute.steps.length - 1 ? '4px' : '0' }}>
                      <span style={{ color: color.muted, flexShrink: 0 }}>{i + 1}.</span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ========== 地理编码 ==========

function geocode(AMap: any, address: string): Promise<{ coords: Coords; city: string }> {
  return new Promise((resolve, reject) => {
    const doGeocode = () => {
      const geocoder = new AMap.Geocoder({});
      geocoder.getLocation(address, (status: string, result: any) => {
        if (status === 'complete' && result.geocodes && result.geocodes.length > 0) {
          const geo = result.geocodes[0];
          const loc = geo.location;
          const city = geo.addressComponent?.city || geo.city || '';
          resolve({
            coords: { lng: loc.getLng(), lat: loc.getLat() },
            city,
          });
        } else {
          reject(new Error(`无法解析地址: ${address}`));
        }
      });
    };

    if (typeof AMap.Geocoder === 'function') {
      doGeocode();
    } else {
      AMap.plugin(['AMap.Geocoder'], () => doGeocode());
    }
  });
}

// ========== 格式化工具 ==========

function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)}公里`;
  }
  return `${meters}米`;
}

function formatDuration(seconds: number): string {
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return m > 0 ? `${h}小时${m}分钟` : `${h}小时`;
  }
  if (seconds >= 60) {
    return `${Math.floor(seconds / 60)}分钟`;
  }
  return `${seconds}秒`;
}
