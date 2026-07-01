'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Download, Edit, Trash2, Layout, CloudSun, Route, MapPin, Clock } from 'lucide-react';
import type { ExportLayout } from '@/lib/exportImage';
import { PhotoPlan } from '@/types';
import { cloudbaseStore } from '@/lib/cloudbaseStore';
import { exportAsImage } from '@/lib/exportImage';
import { formatDate, formatDateCompact } from '@/lib/format';
import { colors, YellowBullet } from '@/lib/shared-styles';

const border = `1px solid ${colors.border}`;
const labelStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  fontSize: '10px',
  fontWeight: '700',
  color: colors.textTertiary,
  letterSpacing: '0.14em',
  fontFamily: '"Courier New", monospace',
  textTransform: 'uppercase',
  marginBottom: '8px',
};

export default function PlanDetail({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [isMobile, setIsMobile] = useState(false);
  const [plan, setPlan] = useState<PhotoPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [dragImgIndex, setDragImgIndex] = useState<number | null>(null);
  const [exportLayout, setExportLayout] = useState<ExportLayout>('portrait');

  // ── 天气状态 ──
  const [weatherData, setWeatherData] = useState<any>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // ── 路线状态 ──
  const [routeResults, setRouteResults] = useState<Record<string, { distance: string; duration: string; steps: string[] }>>({});
  const [routeLoading, setRouteLoading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    loadPlan();
  }, [params.id]);

  const loadPlan = async () => {
    try {
      await cloudbaseStore.init();
      const planData = await cloudbaseStore.getPlan(params.id);
      if (!planData) {
        alert('未找到该拍摄计划');
        router.push('/');
        return;
      }
      setPlan(planData);
    } catch (error) {
      console.error('Failed to load plan:', error);
      alert('加载失败，请重试');
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    if (!plan) return;
    setExporting(true);
    try {
      const filename = `${plan.title}_${formatDateCompact(plan.shootDate)}.jpg`;
      await exportAsImage('plan-content', plan, filename, {
        layout: exportLayout,
        weatherData: weatherData, // 传入天气数据
      });
    } catch (error) {
      console.error('Export failed:', error);
      alert('导出失败，请重试');
    } finally {
      setExporting(false);
    }
  };

  // ── 获取天气 ──
  useEffect(() => {
    if (!plan?.location || !plan?.shootDate) return;
    const fetchWeather = async () => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const date = new Date(plan.shootDate).toISOString().split('T')[0];
        // 加时间戳防止浏览器缓存，确保每次都获取最新天气
        const res = await fetch(`/api/weather?city=${encodeURIComponent(plan.location)}&date=${date}&_t=${Date.now()}`);
        const data = await res.json();
        if (res.ok) {
          setWeatherData(data);
        } else {
          setWeatherError(data.error || '天气查询失败');
        }
      } catch {
        setWeatherError('天气服务不可用');
      } finally {
        setWeatherLoading(false);
      }
    };
    fetchWeather();
  }, [plan?.location, plan?.shootDate]);

  // ── 路线规划 ──
  const fetchRoute = async (from: string, to: string, key: string) => {
    if (routeResults[key] || routeLoading[key]) return;
    setRouteLoading((prev) => ({ ...prev, [key]: true }));
    try {
      const res = await fetch(`/api/route-plan?origin=${encodeURIComponent(from)}&destination=${encodeURIComponent(to)}`);
      const data = await res.json();
      if (res.ok && data.distance) {
        setRouteResults((prev) => ({ ...prev, [key]: data }));
      } else {
        setRouteResults((prev) => ({ ...prev, [key]: { distance: '--', duration: '--', steps: [] } }));
      }
    } catch {
      setRouteResults((prev) => ({ ...prev, [key]: { distance: '--', duration: '--', steps: [] } }));
    } finally {
      setRouteLoading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleDelete = async () => {
    if (!plan) return;
    if (confirm('确定要删除这个拍摄计划吗？')) {
      try {
        await cloudbaseStore.deletePlan(plan.id);
        router.push('/');
      } catch (error) {
        console.error('Failed to delete plan:', error);
        alert('删除失败，请重试');
      }
    }
  };

  const handleSetCover = async (index: number) => {
    if (!plan) return;
    const updated = { ...plan, coverImageIndex: index };
    try {
      await cloudbaseStore.updatePlan(updated);
      setPlan(updated);
    } catch (error) {
      console.error('Failed to update cover:', error);
    }
  };

  // ── 例图拖拽排序 ──
  const handleImgDragStart = (e: React.DragEvent, index: number) => {
    setDragImgIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    (e.currentTarget as HTMLElement).style.opacity = '0.5';
  };

  const handleImgDragEnd = (e: React.DragEvent) => {
    setDragImgIndex(null);
    (e.currentTarget as HTMLElement).style.opacity = '1';
  };

  const handleImgDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragImgIndex === null || dragImgIndex === index || !plan) return;

    const newImages = [...plan.exampleImages];
    const [moved] = newImages.splice(dragImgIndex, 1);
    newImages.splice(index, 0, moved);

    // 如果拖拽影响了封面索引，同步更新
    let newCoverIndex = plan.coverImageIndex ?? 0;
    if (dragImgIndex === newCoverIndex) {
      newCoverIndex = index;
    } else if (dragImgIndex < newCoverIndex && index >= newCoverIndex) {
      newCoverIndex--;
    } else if (dragImgIndex > newCoverIndex && index <= newCoverIndex) {
      newCoverIndex++;
    }

    setPlan({ ...plan, exampleImages: newImages, coverImageIndex: newCoverIndex });
    setDragImgIndex(index);
  };

  const handleImgDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragImgIndex(null);
    if (!plan) return;
    try {
      await cloudbaseStore.updatePlan(plan);
    } catch (error) {
      console.error('Failed to save image order:', error);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <span style={{
          fontSize: '12px',
          color: colors.textTertiary,
          fontFamily: '"Courier New", monospace',
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
        }}>
          LOADING...
        </span>
      </div>
    );
  }

  if (!plan) return null;

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#ffffff',
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: isMobile ? '0 16px' : '0 24px',
      }}>
        {/* ─── Navbar ───────────────────────────── */}
        <nav style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          backgroundColor: '#ffffff',
          borderBottom: border,
          padding: '16px 0',
          marginBottom: '32px',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            flexWrap: isMobile ? 'wrap' : 'nowrap',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
              <Link
                href="/"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  color: colors.textTertiary,
                  padding: '4px',
                  flexShrink: 0,
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = colors.text; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = colors.textTertiary; }}
              >
                <ArrowLeft style={{ width: '20px', height: '20px' }} />
              </Link>
              <div style={{ minWidth: 0 }}>
                <div style={{
                  fontSize: '10px',
                  fontWeight: '700',
                  color: colors.textTertiary,
                  letterSpacing: '0.16em',
                  fontFamily: '"Courier New", monospace',
                  textTransform: 'uppercase',
                  marginBottom: '4px',
                }}>
                  // PHOTOGRAPHY_PLAN
                </div>
                <h1 style={{
                  fontSize: isMobile ? '16px' : '18px',
                  fontWeight: '800',
                  color: colors.text,
                  margin: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  letterSpacing: '-0.01em',
                }}>
                  {plan.title}
                </h1>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
              {/* 布局切换 */}
              <div style={{
                display: 'flex',
                border: `1px solid ${colors.border}`,
                overflow: 'hidden',
              }}>
                {(['portrait', 'landscape'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setExportLayout(mode)}
                    title={mode === 'portrait' ? '竖版导出' : '横版导出'}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: isMobile ? '6px 8px' : '8px 10px',
                      border: 'none',
                      backgroundColor: exportLayout === mode ? colors.text : '#ffffff',
                      color: exportLayout === mode ? colors.bg : colors.textTertiary,
                      cursor: 'pointer',
                      fontSize: '11px',
                      fontWeight: exportLayout === mode ? '700' : '400',
                      fontFamily: '"Courier New", monospace',
                      letterSpacing: '0.04em',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={(e) => {
                      if (exportLayout !== mode) e.currentTarget.style.color = colors.text;
                    }}
                    onMouseLeave={(e) => {
                      if (exportLayout !== mode) e.currentTarget.style.color = colors.textTertiary;
                    }}
                  >
                    <Layout style={{
                      width: '12px',
                      height: '12px',
                      transform: mode === 'landscape' ? 'rotate(90deg)' : 'none',
                    }} />
                    {!isMobile && (mode === 'portrait' ? '竖' : '横')}
                  </button>
                ))}
              </div>

              <button
                onClick={handleExport}
                disabled={exporting}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: isMobile ? '8px 12px' : '10px 16px',
                  backgroundColor: colors.text,
                  color: colors.bg,
                  fontWeight: '700',
                  fontSize: isMobile ? '11px' : '12px',
                  border: 'none',
                  cursor: exporting ? 'not-allowed' : 'pointer',
                  opacity: exporting ? 0.5 : 1,
                  letterSpacing: '0.04em',
                  transition: 'opacity 0.15s',
                }}
                onMouseEnter={(e) => { if (!exporting) e.currentTarget.style.opacity = '0.85'; }}
                onMouseLeave={(e) => { if (!exporting) e.currentTarget.style.opacity = '1'; }}
              >
                <Download style={{ width: '14px', height: '14px' }} />
                {!isMobile && <span>{exporting ? 'EXPORTING...' : '导出图片'}</span>}
              </button>
              <Link
                href={`/plan/${plan.id}/edit`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: isMobile ? '8px 12px' : '10px 16px',
                  backgroundColor: '#ffffff',
                  color: colors.textSecondary,
                  border,
                  fontWeight: '600',
                  fontSize: isMobile ? '11px' : '12px',
                  textDecoration: 'none',
                  letterSpacing: '0.04em',
                  transition: 'border-color 0.15s',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = colors.text; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = colors.border; }}
              >
                <Edit style={{ width: '14px', height: '14px' }} />
                {!isMobile && <span>编辑</span>}
              </Link>
              <button
                onClick={handleDelete}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: isMobile ? '8px 12px' : '10px 16px',
                  backgroundColor: '#ffffff',
                  color: colors.textTertiary,
                  border,
                  cursor: 'pointer',
                  fontSize: isMobile ? '11px' : '12px',
                  letterSpacing: '0.04em',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#e00';
                  e.currentTarget.style.borderColor = '#e00';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = colors.textTertiary;
                  e.currentTarget.style.borderColor = colors.border;
                }}
              >
                <Trash2 style={{ width: '14px', height: '14px' }} />
                {!isMobile && <span>删除</span>}
              </button>
            </div>
          </div>
        </nav>

        {/* ─── Plan Content ────────────────────── */}
        <div
          id="plan-content"
          style={{
            backgroundColor: '#ffffff',
            border,
          }}
        >
          {/* Header */}
          <div style={{
            padding: isMobile ? '28px' : '36px',
            borderBottom: border,
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '24px',
              flexWrap: isMobile ? 'wrap' : 'nowrap',
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2 style={{
                  fontSize: isMobile ? '28px' : '36px',
                  fontWeight: '900',
                  margin: '0 0 8px 0',
                  letterSpacing: '-0.02em',
                  color: colors.text,
                  wordBreak: 'break-word',
                }}>
                  {plan.title}
                </h2>
                <div style={{
                  fontSize: '11px',
                  color: colors.textTertiary,
                  fontFamily: '"Courier New", monospace',
                  letterSpacing: '0.08em',
                }}>
                  创建于 {formatDate(plan.createdAt)}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={labelStyle}>SHOOT DATE</div>
                <div style={{
                  fontSize: isMobile ? '24px' : '32px',
                  fontWeight: '900',
                  color: colors.text,
                  letterSpacing: '0.02em',
                }}>
                  {formatDate(plan.shootDate)}
                </div>
              </div>
            </div>
          </div>

          {/* Weather */}
          {plan.location && (
            <div style={{
              padding: isMobile ? '16px 24px' : '20px 32px',
              borderBottom: border,
            }}>
              {weatherLoading && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CloudSun style={{ width: '14px', height: '14px', color: colors.textTertiary }} />
                  <span style={{
                    fontSize: '11px',
                    color: colors.textTertiary,
                    fontFamily: '"Courier New", monospace',
                    letterSpacing: '0.08em',
                  }}>
                    FETCHING WEATHER...
                  </span>
                </div>
              )}
              {weatherError && (
                <div style={{
                  fontSize: '11px',
                  color: colors.textTertiary,
                  fontFamily: '"Courier New", monospace',
                }}>
                  {weatherError}
                </div>
              )}
              {weatherData && !weatherLoading && (
                <div style={{
                  display: 'flex',
                  gap: isMobile ? '12px' : '24px',
                  flexWrap: isMobile ? 'wrap' : 'nowrap',
                  alignItems: 'flex-start',
                }}>
                  {/* Current weather + details combined */}
                  <div style={{ flex: '0 0 auto', minWidth: '180px' }}>
                    <div style={labelStyle}>
                      <CloudSun style={{ width: '12px', height: '12px' }} />
                      WEATHER
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                      <span style={{
                        fontSize: isMobile ? '26px' : '32px',
                        fontWeight: '900',
                        color: colors.text,
                        lineHeight: 1,
                      }}>
                        {weatherData.current.temp}°C
                      </span>
                      <span style={{
                        fontSize: '12px',
                        color: colors.textSecondary,
                        fontWeight: '600',
                      }}>
                        {weatherData.current.icon} {weatherData.current.description}
                      </span>
                    </div>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, auto)',
                      gap: '4px 16px',
                      marginTop: '6px',
                    }}>
                      {[
                        { label: '体感', value: `${weatherData.current.feelsLike}°` },
                        { label: '湿度', value: `${weatherData.current.humidity}%` },
                        { label: '风', value: `${weatherData.current.windDir} ${weatherData.current.windSpeed}` },
                        { label: '能见度', value: weatherData.current.visibility },
                      ].map((item) => (
                        <div key={item.label} style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                          <span style={{
                            fontSize: '9px',
                            fontWeight: '700',
                            color: colors.textTertiary,
                            fontFamily: '"Courier New", monospace',
                            letterSpacing: '0.1em',
                            textTransform: 'uppercase',
                          }}>
                            {item.label}
                          </span>
                          <span style={{
                            fontSize: '11px',
                            fontWeight: '600',
                            color: colors.text,
                          }}>
                            {item.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Target day forecast */}
                  {weatherData.targetDay && (
                    <div style={{
                      flex: '0 0 auto',
                      minWidth: '120px',
                      padding: '8px 12px',
                      backgroundColor: '#F8F8F8',
                    }}>
                      <div style={{
                        fontSize: '9px',
                        fontWeight: '700',
                        color: colors.textTertiary,
                        fontFamily: '"Courier New", monospace',
                        letterSpacing: '0.1em',
                        marginBottom: '4px',
                      }}>
                        拍摄日 {weatherData.targetDay.date}
                      </div>
                      <div style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: '4px',
                      }}>
                        <span style={{ fontSize: '20px', fontWeight: '900', color: colors.text }}>
                          {weatherData.targetDay.tempMax}°
                        </span>
                        <span style={{ fontSize: '12px', color: colors.textTertiary, fontWeight: '600' }}>
                          / {weatherData.targetDay.tempMin}°
                        </span>
                      </div>
                      <div style={{
                        fontSize: '11px',
                        color: colors.textSecondary,
                        fontWeight: '600',
                        marginTop: '2px',
                      }}>
                        {weatherData.targetDay.icon} {weatherData.targetDay.description}
                      </div>
                      <div style={{
                        fontSize: '9px',
                        color: colors.textTertiary,
                        marginTop: '4px',
                      }}>
                        {weatherData.targetDay.windDir} {weatherData.targetDay.windSpeed}
                        {weatherData.targetDay.sunrise && (
                          <span style={{ marginLeft: '8px' }}>
                            🌅 {weatherData.targetDay.sunrise}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* No target day, show forecast summary */}
                  {!weatherData.targetDay && weatherData.forecast && weatherData.forecast.length > 0 && (
                    <div style={{ flex: 1, overflow: 'hidden' }}>
                      <div style={labelStyle}>7-DAY FORECAST</div>
                      <div style={{
                        display: 'flex',
                        gap: '8px',
                        overflowX: 'auto',
                      }}>
                        {weatherData.forecast.slice(0, 5).map((d: any) => (
                          <div key={d.date} style={{
                            textAlign: 'center',
                            minWidth: '48px',
                          }}>
                            <div style={{ fontSize: '9px', color: colors.textTertiary, marginBottom: '2px' }}>
                              {d.date.slice(5)}
                            </div>
                            <div style={{
                              fontSize: '13px',
                              fontWeight: '800',
                              color: colors.text,
                            }}>
                              {d.tempMax}°
                            </div>
                            <div style={{ fontSize: '9px', color: colors.textTertiary }}>
                              {d.tempMin}°
                            </div>
                            <div style={{ fontSize: '9px', color: colors.textSecondary, marginTop: '2px' }}>
                              {d.icon}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Content grid */}
          <div style={{ padding: isMobile ? '24px' : '32px' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)',
            }}>
              {[
                { key: 'style', label: 'STYLE', value: plan.style },
                { key: 'location', label: 'LOCATION', value: plan.location },
                { key: 'equipment', label: 'GEAR', value: plan.equipment },
                { key: 'props', label: 'OUTFIT', value: plan.props },
                { key: 'poses', label: 'POSES', value: plan.poses },
              ]
                .filter((f) => f.value)
                .map((field) => (
                  <div
                    key={field.key}
                    style={{
                      padding: '16px 20px',
                      borderBottom: border,
                      borderRight: border,
                    }}
                  >
                    <div style={labelStyle}>
                      <YellowBullet />
                      {field.label}
                    </div>
                    <div style={{
                      fontSize: '16px',
                      fontWeight: '600',
                      color: colors.text,
                      lineHeight: '1.6',
                      whiteSpace: 'pre-wrap',
                    }}>
                      {field.value}
                    </div>
                  </div>
                ))}
            </div>

            {/* Inspiration */}
            {plan.inspiration && (
              <div style={{ padding: '20px 0', borderBottom: border }}>
                <div style={labelStyle}>
                  <YellowBullet />
                  INSPIRATION
                </div>
                <div style={{
                  fontSize: '15px',
                  color: colors.text,
                  lineHeight: '1.8',
                  whiteSpace: 'pre-wrap',
                }}>
                  {plan.inspiration}
                </div>
              </div>
            )}

            {/* Example images */}
            {plan.exampleImages && plan.exampleImages.length > 0 && (
              <div style={{ paddingTop: '20px' }}>
                <div style={{ ...labelStyle, marginBottom: '12px' }}>
                  <YellowBullet />
                  REFERENCE
                </div>
                <div style={{
                  fontSize: '11px',
                  color: colors.textTertiary,
                  marginBottom: '8px',
                }}>
                  拖拽图片可调整顺序 · 点击可设为主页封面
                </div>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: isMobile
                    ? 'repeat(2, 1fr)'
                    : `repeat(${Math.min(plan.exampleImages.length, 4)}, 1fr)`,
                  gap: '4px',
                }}>
                  {plan.exampleImages.map((image, index) => {
                    const isCover = (plan.coverImageIndex ?? 0) === index;
                    return (
                      <div
                        key={index}
                        draggable
                        onDragStart={(e) => handleImgDragStart(e, index)}
                        onDragEnd={handleImgDragEnd}
                        onDragOver={(e) => handleImgDragOver(e, index)}
                        onDrop={handleImgDrop}
                        onClick={() => handleSetCover(index)}
                        style={{
                          position: 'relative',
                          backgroundColor: '#f5f5f5',
                          cursor: 'pointer',
                          border: isCover ? `2px solid ${colors.accent}` : '2px solid transparent',
                          transition: 'border-color 0.15s',
                          boxSizing: 'border-box',
                        }}
                        onMouseEnter={(e) => {
                          if (!isCover) e.currentTarget.style.borderColor = colors.border;
                        }}
                        onMouseLeave={(e) => {
                          if (!isCover) e.currentTarget.style.borderColor = 'transparent';
                        }}
                      >
                        <img
                          src={image}
                          alt={`Example ${index + 1}`}
                          style={{ width: '100%', height: 'auto', display: 'block' }}
                        />
                        {isCover && (
                          <div style={{
                            position: 'absolute',
                            top: '4px',
                            left: '4px',
                            padding: '2px 6px',
                            backgroundColor: colors.accent,
                            color: colors.text,
                            fontSize: '9px',
                            fontWeight: '800',
                            fontFamily: '"Courier New", monospace',
                            letterSpacing: '0.08em',
                          }}>
                            封面
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ─── ITINERARY ──────────────────────── */}
            {plan.itinerary && plan.itinerary.length > 0 && (
              <div style={{ paddingTop: '20px' }}>
                <div style={{ ...labelStyle, marginBottom: '16px' }}>
                  <Route style={{ width: '12px', height: '12px' }} />
                  ITINERARY
                </div>
                <div style={{ position: 'relative' }}>
                  {plan.itinerary.map((item, index) => {
                    const isLast = index === plan.itinerary!.length - 1;
                    const routeKey = `${index}-${index + 1}`;
                    const route = routeResults[routeKey];
                    const routeLoadingItem = routeLoading[routeKey];

                    return (
                      <div key={item.id}>
                        {/* 行程项 */}
                        <div style={{
                          display: 'flex',
                          gap: '16px',
                          paddingBottom: isLast ? '0' : '0',
                        }}>
                          {/* 时间线左侧 */}
                          <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            width: '52px',
                            flexShrink: 0,
                          }}>
                            {item.time && (
                              <span style={{
                                fontSize: '11px',
                                fontWeight: '800',
                                color: colors.text,
                                fontFamily: '"Courier New", monospace',
                                letterSpacing: '0.02em',
                                marginBottom: '8px',
                              }}>
                                {item.time}
                              </span>
                            )}
                            <div style={{
                              width: '10px',
                              height: '10px',
                              borderRadius: '50%',
                              backgroundColor: colors.text,
                              flexShrink: 0,
                            }} />
                            {!isLast && (
                              <div style={{
                                width: '2px',
                                flex: 1,
                                minHeight: '40px',
                                backgroundColor: colors.border,
                                marginTop: '4px',
                              }} />
                            )}
                          </div>

                          {/* 内容 */}
                          <div style={{
                            flex: 1,
                            paddingBottom: isLast ? '0' : '4px',
                          }}>
                            <div style={{
                              fontSize: '14px',
                              fontWeight: '700',
                              color: colors.text,
                              marginBottom: '4px',
                            }}>
                              {item.activity || `拍摄点 ${index + 1}`}
                            </div>
                            {item.location && (
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '11px',
                                color: colors.textSecondary,
                                marginBottom: '2px',
                              }}>
                                <MapPin style={{ width: '10px', height: '10px', flexShrink: 0 }} />
                                {item.location}
                              </div>
                            )}
                            {item.notes && (
                              <div style={{
                                fontSize: '10px',
                                color: colors.textTertiary,
                                fontStyle: 'italic',
                              }}>
                                {item.notes}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 路线信息（两站之间） */}
                        {!isLast && plan.itinerary![index].location && plan.itinerary![index + 1].location && (
                          <div style={{
                            marginLeft: '68px',
                            marginBottom: '16px',
                            marginTop: '4px',
                          }}>
                            {!route && !routeLoadingItem && (
                              <button
                                onClick={() =>
                                  fetchRoute(
                                    plan.itinerary![index].location,
                                    plan.itinerary![index + 1].location,
                                    routeKey
                                  )
                                }
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '3px 10px',
                                  backgroundColor: 'transparent',
                                  color: colors.textTertiary,
                                  border: `1px dashed ${colors.border}`,
                                  fontSize: '10px',
                                  fontWeight: '600',
                                  cursor: 'pointer',
                                  fontFamily: '"Courier New", monospace',
                                  letterSpacing: '0.04em',
                                  transition: 'all 0.15s',
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.borderColor = colors.text;
                                  e.currentTarget.style.color = colors.text;
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.borderColor = colors.border;
                                  e.currentTarget.style.color = colors.textTertiary;
                                }}
                              >
                                <Route style={{ width: '10px', height: '10px' }} />
                                规划路线
                              </button>
                            )}
                            {routeLoadingItem && (
                              <div style={{
                                fontSize: '10px',
                                color: colors.textTertiary,
                                fontFamily: '"Courier New", monospace',
                                letterSpacing: '0.04em',
                              }}>
                                CALCULATING ROUTE...
                              </div>
                            )}
                            {route && (
                              <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '14px',
                                padding: '6px 12px',
                                backgroundColor: '#F8F8F8',
                                fontSize: '11px',
                                fontWeight: '600',
                                color: colors.textSecondary,
                              }}>
                                <span>
                                  <Route style={{ width: '10px', height: '10px', marginRight: '4px', verticalAlign: '-1px' }} />
                                  {route.distance}
                                </span>
                                <span>
                                  <Clock style={{ width: '10px', height: '10px', marginRight: '4px', verticalAlign: '-1px' }} />
                                  {route.duration}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div style={{
            padding: isMobile ? '16px 24px' : '20px 32px',
            borderTop: border,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span style={{
              fontSize: '10px',
              color: colors.textTertiary,
              fontFamily: '"Courier New", monospace',
              letterSpacing: '0.08em',
            }}>
              photography-plan-generator · v1.2
            </span>
            <span style={{
              fontSize: '10px',
              fontWeight: '800',
              color: colors.text,
              fontFamily: '"Courier New", monospace',
              letterSpacing: '0.22em',
              border: `1.5px solid ${colors.text}`,
              padding: '4px 10px',
              textTransform: 'uppercase',
            }}>
              DRAFT
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
