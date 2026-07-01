'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, MapPin, X } from 'lucide-react';
import { loadAmapSDK } from '@/lib/amap';

interface AmapPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (address: string) => void;
  initialAddress?: string;
}

interface SearchResult {
  id: string;
  name: string;
  address: string;
  location: { lng: number; lat: number };
}

const DEFAULT_CENTER = [114.0579, 22.5431] as [number, number];

export default function AmapPicker({ visible, onClose, onSelect, initialAddress }: AmapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const geocoderRef = useRef<any>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [selectedName, setSelectedName] = useState('');
  const [searching, setSearching] = useState(false);

  // 初始化地图
  useEffect(() => {
    if (!visible) return;

    let cancelled = false;

    async function init() {
      setLoading(true);
      setError('');
      setSelectedAddress('');
      setSelectedName('');
      setSearchText('');
      setSearchResults([]);
      setShowResults(false);

      try {
        await loadAmapSDK();
        if (cancelled) return;

        // 等待 DOM 布局结算
        await new Promise<void>((resolve) => {
          const check = () => {
            const el = mapContainerRef.current;
            if (el && el.offsetWidth > 0 && el.offsetHeight > 0) {
              resolve();
            } else {
              requestAnimationFrame(check);
            }
          };
          check();
        });

        if (cancelled) return;

        const AMap = (window as any).AMap;

        // ⭐ 只预加载 Geocoder（唯一可靠的插件）
        await new Promise<void>((resolve, reject) => {
          AMap.plugin(['AMap.Geocoder'], () => {
            if (typeof AMap.Geocoder === 'function') {
              resolve();
            } else {
              reject(new Error('Geocoder 插件注册失败'));
            }
          });
        });

        // 创建 Geocoder 实例
        geocoderRef.current = new AMap.Geocoder({
          city: '',       // 全国范围
          radius: 1000,   // 逆地理编码搜索半径
        });

        const map = new AMap.Map(mapContainerRef.current, {
          zoom: 13,
          center: DEFAULT_CENTER,
          resizeEnable: true,
        });
        mapRef.current = map;

        // 点击地图选点 → 逆地理编码获取附近地名
        map.on('click', (e: any) => {
          const lnglat = e.lnglat;
          const lng = lnglat.getLng ? lnglat.getLng() : lnglat.lng;
          const lat = lnglat.getLat ? lnglat.getLat() : lnglat.lat;
          setPlaceMarker(lng, lat);
          doReverseGeocode(lng, lat);
        });

        // 初始地址定位
        if (initialAddress) {
          doGeocode(initialAddress);
        }

        map.on('complete', () => {
          if (!cancelled) {
            setLoading(false);
            setTimeout(() => { try { map.resize(); } catch (_) {} }, 100);
          }
        });

        setTimeout(() => {
          if (!cancelled && loading) setLoading(false);
        }, 3000);

      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || '地图加载失败');
          setLoading(false);
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        try { mapRef.current.destroy(); } catch (_) {}
        mapRef.current = null;
        markerRef.current = null;
        geocoderRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialAddress]);

  // 放置标记
  const setPlaceMarker = (lng: number, lat: number) => {
    if (!mapRef.current) return;
    const AMap = (window as any).AMap;
    if (markerRef.current) {
      try { mapRef.current.remove(markerRef.current); } catch (_) {}
    }

    const marker = new AMap.Marker({
      position: [lng, lat],
      animation: 'AMAP_ANIMATION_DROP',
    });
    markerRef.current = marker;
    mapRef.current.add(marker);
  };

  // 逆地理编码：坐标 → 地名（点击地图时调用）
  const doReverseGeocode = (lng: number, lat: number) => {
    const geo = geocoderRef.current;
    if (!geo) {
      // Geocoder 未就绪，先设坐标
      setSelectedAddress(`${lng.toFixed(4)}, ${lat.toFixed(4)}`);
      setSelectedName('');
      return;
    }

    try {
      // v1.4.x Geocoder 用 getLocation 做逆地理编码
      geo.getAddress([lng, lat], (status: string, result: any) => {
        console.log('[AmapPicker] regeocode status:', status, 'result:', result);

        // 尝试多种成功格式
        let addr = '';

        if (status === 'complete') {
          // 格式1: result.regeocode (标准逆地理编码)
          if (result.regeocode) {
            addr = result.regeocode.formattedAddress || '';
            if (result.regeocode.addressComponent) {
              const ac = result.regeocode.addressComponent;
              // 如果有 POI 名称，优先使用
              if (ac.streetNumber && ac.streetNumber.street) {
                addr = `${ac.province || ''}${ac.city || ''}${ac.district || ''}${ac.streetNumber.street}${ac.streetNumber.number || ''}`;
              }
            }
          }
          // 格式2: 直接有 formatted_address
          if (!addr && result.formattedAddress) {
            addr = result.formattedAddress;
          }
        }

        if (addr) {
          setSelectedAddress(addr);
          setSelectedName('');
        } else {
          // 失败或空结果：尝试用附近 POI 补充
          setSelectedAddress(`${lng.toFixed(4)}, ${lat.toFixed(4)}`);
          setSelectedName('');
        }
      });
    } catch (e: any) {
      console.warn('[AmapPicker] reverse geocode error:', e?.message || e);
      setSelectedAddress(`${lng.toFixed(4)}, ${lat.toFixed(4)}`);
      setSelectedName('');
    }
  };

  // 正向地理编码：地名 → 坐标（也用于搜索）
  const doGeocode = (addr: string, onResult?: (results: SearchResult[]) => void) => {
    const geo = geocoderRef.current;
    if (!geo) return;

    try {
      geo.getLocation(addr, (status: string, result: any) => {
        console.log('[AmapPicker] geocode status:', status, 'result:', result);

        if (status === 'complete' && result.geocodes && Array.isArray(result.geocodes)) {
          const items: SearchResult[] = result.geocodes.map((geoItem: any, i: number) => {
            let lng = 0, lat = 0;
            if (typeof geoItem.location === 'string') {
              const parts = geoItem.location.split(',');
              lng = parseFloat(parts[0]) || 0;
              lat = parseFloat(parts[1]) || 0;
            } else if (geoItem.location) {
              lng = geoItem.location.getLng ? geoItem.location.getLng() : (geoItem.location.lng || 0);
              lat = geoItem.location.getLat ? geoItem.location.getLat() : (geoItem.location.lat || 0);
            }
            return {
              id: String(i),
              name: geoItem.formattedAddress || addr,
              address: geoItem.formattedAddress || addr,
              location: { lng, lat },
            };
          });

          // 第一个结果自动定位到地图上
          if (items.length > 0 && mapRef.current) {
            mapRef.current.setCenter([items[0].location.lng, items[0].location.lat]);
            setPlaceMarker(items[0].location.lng, items[0].location.lat);
            setSelectedAddress(items[0].address || items[0].name);
          }

          // 如果传入了回调（用于搜索列表），返回结果
          if (onResult) {
            onResult(items);
          }
        } else {
          if (onResult) onResult([]);
        }
      });
    } catch (e: any) {
      console.warn('[AmapPicker] geocode error:', e?.message || e);
      if (onResult) onResult([]);
    }
  };

  // 搜索 —— 使用 Geocoder 正向地理编码（100% 可靠）
  const handleSearch = useCallback(async (text: string) => {
    setSearchText(text);

    if (!text.trim()) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    setSearching(true);
    setError('');

    const AMap = (window as any).AMap;
    if (!AMap) {
      setError('地图 SDK 未加载');
      setSearching(false);
      return;
    }

    if (!geocoderRef.current) {
      setError('地理编码器未就绪');
      setSearching(false);
      return;
    }

    // 直接用 Geocoder 做「关键词 → 地址」搜索
    doGeocode(text, (results) => {
      setSearchResults(results);
      setShowResults(results.length > 0);
      setSearching(false);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 选择搜索结果
  const selectSearchResult = (item: SearchResult) => {
    if (mapRef.current) {
      mapRef.current.setCenter([item.location.lng, item.location.lat]);
      mapRef.current.setZoom(16);
      setPlaceMarker(item.location.lng, item.location.lat);
    }
    setSelectedAddress(item.address || item.name);
    setSelectedName(item.name);
    setShowResults(false);
    setSearchText(item.name);
  };

  // 确认选择
  const handleConfirm = () => {
    if (!selectedAddress) return;
    onSelect(selectedName ? `${selectedName}（${selectedAddress}）` : selectedAddress);
    onClose();
  };

  // 关闭
  const handleClose = () => {
    setShowResults(false);
    onClose();
  };

  if (!visible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(0,0,0,0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '800px',
          height: '85vh',
          maxHeight: '700px',
          backgroundColor: '#fff',
          border: '1px solid #333',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
          fontFamily: '"Courier New", monospace',
        }}
      >
        {/* 顶部栏 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 0,
            padding: 0,
            borderBottom: '1px solid #333',
            backgroundColor: '#fff',
            flexShrink: 0,
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div style={{ padding: '10px 14px', borderRight: '1px solid #333', flexShrink: 0 }}>
            <MapPin style={{ width: 16, height: 16, color: '#333' }} />
          </div>
          <div style={{ flex: 1, position: 'relative' }}>
            <input
              type="text"
              value={searchText}
              onChange={(e) => handleSearch(e.target.value)}
              onFocus={() => { if (searchResults.length > 0) setShowResults(true); }}
              placeholder="搜索地点..."
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                padding: '12px 14px',
                fontSize: 14,
                fontFamily: '"Courier New", monospace',
                backgroundColor: 'transparent',
                color: '#333',
              }}
            />
            {searching && (
              <div style={{
                position: 'absolute',
                right: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: 11,
                color: '#999',
              }}>
                搜索中...
              </div>
            )}
            {/* 搜索结果下拉 */}
            {showResults && searchResults.length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  backgroundColor: '#fff',
                  border: '1px solid #333',
                  borderTop: '1px solid #ddd',
                  maxHeight: 240,
                  overflowY: 'auto',
                  zIndex: 10,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                }}
              >
                {searchResults.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => selectSearchResult(item)}
                    style={{
                      padding: '10px 14px',
                      cursor: 'pointer',
                      borderBottom: '1px solid #eee',
                      transition: 'background 0.1s',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = '#f5f5f5'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = '#fff'; }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#333', marginBottom: 2 }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#999' }}>
                      {item.address}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={handleClose}
            style={{
              padding: '10px 14px',
              border: 'none',
              borderLeft: '1px solid #333',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              color: '#333',
              display: 'flex',
              alignItems: 'center',
              flexShrink: 0,
            }}
          >
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>

        {/* 地图区域 */}
        <div style={{ flex: 1, position: 'relative', backgroundColor: '#f0f0f0', minHeight: 0 }}>
          <div ref={mapContainerRef} className="amap-container" style={{ position: 'absolute', inset: 0 }} />

          {loading && (
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.9)', zIndex: 5,
            }}>
              <div style={{ fontSize: 12, color: '#666', fontFamily: '"Courier New", monospace', letterSpacing: '0.04em' }}>
                LOADING MAP...
              </div>
            </div>
          )}

          {error && (
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.95)', zIndex: 5,
              gap: 12, padding: 32, textAlign: 'center',
            }}>
              <div style={{ fontSize: 13, color: '#c00', fontFamily: '"Courier New", monospace', letterSpacing: '0.04em', maxWidth: 400, lineHeight: 1.6 }}>
                {error}
              </div>
              <button
                onClick={() => setError('')}
                style={{
                  padding: '8px 24px', border: '2px solid #333',
                  backgroundColor: '#fff', cursor: 'pointer',
                  fontSize: 12, fontFamily: '"Courier New", monospace', fontWeight: 700,
                }}
              >
                关闭
              </button>
            </div>
          )}
        </div>

        {/* 底部栏 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            borderTop: '1px solid #333',
            backgroundColor: '#fff',
            flexShrink: 0,
            gap: 12,
          }}
        >
          <div style={{
            flex: 1, fontSize: 12,
            color: selectedAddress ? '#333' : '#999',
            fontFamily: '"Courier New", monospace',
            letterSpacing: '0.04em',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {selectedAddress ? (
              <>
                <MapPin style={{ width: 12, height: 12, verticalAlign: 'middle', marginRight: 4, color: '#333' }} />
                {selectedAddress}
              </>
            ) : (
              '点击地图选择地点，或搜索 POI'
            )}
          </div>
          <button
            onClick={handleConfirm}
            disabled={!selectedAddress}
            style={{
              padding: '8px 24px',
              backgroundColor: selectedAddress ? '#000' : '#ccc',
              color: '#fff',
              border: 'none',
              cursor: selectedAddress ? 'pointer' : 'not-allowed',
              fontSize: 12,
              fontWeight: 700,
              fontFamily: '"Courier New", monospace',
              letterSpacing: '0.06em',
              whiteSpace: 'nowrap',
            }}
          >
            确认选择
          </button>
        </div>
      </div>
    </div>
  );
}
