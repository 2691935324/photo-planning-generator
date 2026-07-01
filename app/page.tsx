'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import Link from 'next/link';
import { Plus, Trash2, Download, Upload, Search, GripVertical, Copy } from 'lucide-react';
import { PhotoPlanCard } from '@/types';
import { cloudbaseStore } from '@/lib/cloudbaseStore';
import { exportAllPlans, importPlansFromJSON } from '@/lib/dataPort';
import { formatDate } from '@/lib/format';
import { colors, LabelText } from '@/lib/shared-styles';

export default function Home() {
  const [plans, setPlans] = useState<PhotoPlanCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // 筛选后的计划列表（实时搜索）
  const displayedPlans = useMemo(() => {
    if (!searchQuery.trim()) return plans;
    const q = searchQuery.toLowerCase();
    return plans.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.style.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
    );
  }, [plans, searchQuery]);

  useEffect(() => {
    const loadPlans = async () => {
      try {
        await cloudbaseStore.init();
        const allPlans = await cloudbaseStore.getAllPlanCards();
        setPlans(allPlans);
      } catch (error) {
        console.error('Failed to load plans:', error);
      } finally {
        setLoading(false);
      }
    };

    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    loadPlans();
    checkMobile();

    // 实时同步：监听云端数据变更，自动刷新列表
    let unsubscribe: (() => void) | undefined;
    loadPlans().then(() => {
      unsubscribe = cloudbaseStore.onDataChange(() => {
        cloudbaseStore.getAllPlanCards().then(setPlans);
      });
    });

    const handleResize = () => checkMobile();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      unsubscribe?.();
    };
  }, []);

  const handleDelete = async (id: string) => {
    if (confirm('确定要删除这个拍摄计划吗？')) {
      try {
        await cloudbaseStore.deletePlan(id);
        const allPlans = await cloudbaseStore.getAllPlanCards();
        setPlans(allPlans);
      } catch (error) {
        console.error('Failed to delete plan:', error);
        alert('删除失败，请重试');
      }
    }
  };

  const handleExport = async () => {
    try {
      await exportAllPlans();
    } catch (error) {
      console.error('Export failed:', error);
      alert('导出失败，请重试');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await importPlansFromJSON(file);
      let message = `成功导入 ${result.imported} 个计划`;
      if (result.skipped > 0) {
        message += `，跳过 ${result.skipped} 个已存在的计划`;
      }
      message += '。';
      alert(message);

      // 刷新列表
      const allPlans = await cloudbaseStore.getAllPlanCards();
      setPlans(allPlans);
    } catch (error) {
      console.error('Import failed:', error);
      alert(error instanceof Error ? error.message : '导入失败，请检查文件格式');
    } finally {
      // 重置 file input 以便重复导入同一文件
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // ── 拖拽排序 ──
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    (e.currentTarget as HTMLElement).style.opacity = '0.4';
  };

  const handleDragEnd = (e: React.DragEvent) => {
    setDragIndex(null);
    (e.currentTarget as HTMLElement).style.opacity = '1';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;

    const newPlans = [...plans];
    const [moved] = newPlans.splice(dragIndex, 1);
    newPlans.splice(index, 0, moved);
    setPlans(newPlans);
    setDragIndex(index);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragIndex(null);
    try {
      const orders = plans.map((p, i) => ({
        id: p.id,
        sortOrder: plans.length - i,
      }));
      await cloudbaseStore.updateSortOrders(orders);
    } catch (error) {
      console.error('Failed to save sort order:', error);
    }
  };

  const isSearching = searchQuery.trim().length > 0;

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
          borderBottom: `1px solid ${colors.border}`,
          padding: '16px 0',
          marginBottom: '32px',
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <div>
              <div style={{
                fontSize: '10px',
                fontWeight: '700',
                color: colors.textTertiary,
                letterSpacing: '0.16em',
                fontFamily: '"Courier New", monospace',
                textTransform: 'uppercase',
                marginBottom: '6px',
              }}>
                // PHOTOGRAPHY_PLAN
              </div>
              <h1 style={{
                fontSize: isMobile ? '20px' : '24px',
                fontWeight: '800',
                color: colors.text,
                margin: 0,
                letterSpacing: '-0.02em',
              }}>
                拍摄策划
              </h1>
            </div>

            <Link
              href="/create"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 20px',
                backgroundColor: colors.text,
                color: colors.bg,
                fontSize: '12px',
                fontWeight: '700',
                letterSpacing: '0.06em',
                textDecoration: 'none',
                transition: 'opacity 0.15s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.8'; }}
              onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
            >
              <Plus style={{ width: '14px', height: '14px' }} />
              {isMobile ? '新建' : '创建计划'}
            </Link>
          </div>
        </nav>

        {/* ─── Content ─────────────────────────── */}
        <main>
          {loading ? (
            <div style={{
              textAlign: 'center',
              padding: '80px 20px',
              color: colors.textTertiary,
              fontSize: '13px',
              fontFamily: '"Courier New", monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.12em',
            }}>
              LOADING...
            </div>
          ) : plans.length === 0 ? (
            /* ─── Empty State ─────────────────── */
            <div style={{
              padding: '80px 32px',
              textAlign: 'center',
              border: `1px solid ${colors.border}`,
            }}>
              <LabelText style={{ marginBottom: '16px', justifyContent: 'center' }}>
                GET STARTED
              </LabelText>
              <h2 style={{
                fontSize: '20px',
                fontWeight: '700',
                color: colors.text,
                margin: '0 0 8px 0',
                letterSpacing: '-0.01em',
              }}>
                还没有拍摄计划
              </h2>
              <p style={{
                color: colors.textSecondary,
                fontSize: '14px',
                lineHeight: '1.6',
                maxWidth: '360px',
                margin: '0 auto 24px',
              }}>
                开始创建你的第一个摄影前期策划方案
              </p>
              <Link
                href="/create"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 24px',
                  backgroundColor: colors.text,
                  color: colors.bg,
                  fontSize: '12px',
                  fontWeight: '700',
                  letterSpacing: '0.06em',
                  textDecoration: 'none',
                  transition: 'opacity 0.15s',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.8'; }}
                onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
              >
                <Plus style={{ width: '14px', height: '14px' }} />
                创建新计划
              </Link>
            </div>
          ) : (
            /* ─── Plans Grid ──────────────────── */
            <div>
              <div style={{
                marginBottom: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                flexWrap: 'wrap',
              }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
                  <LabelText>PLANS</LabelText>
                  <span style={{
                    fontSize: '13px',
                    color: colors.textTertiary,
                    fontFamily: '"Courier New", monospace',
                  }}>
                    {plans.length}
                  </span>
                </div>

                {/* 搜索框 */}
                <div style={{ position: 'relative', maxWidth: '280px', width: '100%' }}>
                  <Search style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '14px',
                    height: '14px',
                    color: colors.textTertiary,
                  }} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜索标题 / 风格 / 地点..."
                    style={{
                      width: '100%',
                      padding: '8px 12px 8px 34px',
                      border: `1px solid ${colors.border}`,
                      fontSize: '11px',
                      color: colors.text,
                      backgroundColor: '#ffffff',
                      fontFamily: '"Courier New", monospace',
                      letterSpacing: '0.04em',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = colors.text; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = colors.border; }}
                  />
                </div>
              </div>

              {displayedPlans.length === 0 ? (
                <div style={{
                  padding: '48px 32px',
                  textAlign: 'center',
                  border: `1px solid ${colors.border}`,
                  color: colors.textTertiary,
                  fontSize: '13px',
                  fontFamily: '"Courier New", monospace',
                  letterSpacing: '0.08em',
                }}>
                  没有匹配的计划
                </div>
              ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '0',
                border: `1px solid ${colors.border}`,
              }}>
                {displayedPlans.map((plan, index) => (
                  <div
                    key={plan.id}
                    draggable={!isSearching}
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDrop={handleDrop}
                    style={{
                      backgroundColor: '#ffffff',
                      border: `1px solid ${colors.border}`,
                      margin: '-1px 0 0 -1px',
                      transition: 'border-color 0.15s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = colors.text;
                      e.currentTarget.style.zIndex = '1';
                      e.currentTarget.style.position = 'relative';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = colors.border;
                      e.currentTarget.style.zIndex = '0';
                    }}
                  >
                    {/* Thumbnail */}
                    {plan.thumbnailImage && (
                      <div style={{
                        width: '100%',
                        aspectRatio: '3/4',
                        overflow: 'hidden',
                        borderBottom: `1px solid ${colors.border}`,
                        backgroundColor: '#f5f5f5',
                      }}>
                        <img
                          src={plan.thumbnailImage}
                          alt={plan.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      </div>
                    )}

                    {/* Card content */}
                    <div style={{ padding: '20px 24px' }}>
                      <h3 style={{
                        fontSize: '18px',
                        fontWeight: '700',
                        color: colors.text,
                        margin: '0 0 12px 0',
                        lineHeight: '1.3',
                        letterSpacing: '-0.01em',
                        wordBreak: 'break-word',
                      }}>
                        {plan.title}
                      </h3>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
                        {plan.style && (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px 10px',
                            border: `1px solid ${colors.border}`,
                            fontSize: '10px',
                            color: colors.textSecondary,
                            fontFamily: '"Courier New", monospace',
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                          }}>
                            {plan.style}
                          </span>
                        )}
                        {plan.location && (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px 10px',
                            border: `1px solid ${colors.border}`,
                            fontSize: '10px',
                            color: colors.textSecondary,
                            fontFamily: '"Courier New", monospace',
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                          }}>
                            {plan.location}
                          </span>
                        )}
                      </div>

                      {plan.shootDate && (
                        <div style={{
                          fontSize: '11px',
                          color: colors.textTertiary,
                          fontFamily: '"Courier New", monospace',
                          letterSpacing: '0.08em',
                          marginBottom: '16px',
                        }}>
                          {formatDate(plan.shootDate)}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <Link
                          href={`/plan/${plan.id}`}
                          style={{
                            flex: 1,
                            textAlign: 'center',
                            padding: '8px 16px',
                            backgroundColor: colors.text,
                            color: colors.bg,
                            fontSize: '11px',
                            fontWeight: '700',
                            letterSpacing: '0.06em',
                            textDecoration: 'none',
                            transition: 'opacity 0.15s',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.8'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
                        >
                          查看详情
                        </Link>
                        <Link
                          href={`/create?template=${plan.id}`}
                          title="基于此计划创建副本"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '8px',
                            backgroundColor: 'transparent',
                            color: colors.textTertiary,
                            border: `1px solid ${colors.border}`,
                            cursor: 'pointer',
                            transition: 'all 0.15s',
                            textDecoration: 'none',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.color = colors.accent;
                            e.currentTarget.style.borderColor = colors.accent;
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.color = colors.textTertiary;
                            e.currentTarget.style.borderColor = colors.border;
                          }}
                        >
                          <Copy style={{ width: '14px', height: '14px' }} />
                        </Link>
                        <button
                          onClick={() => handleDelete(plan.id)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '8px',
                            backgroundColor: 'transparent',
                            color: colors.textTertiary,
                            border: `1px solid ${colors.border}`,
                            cursor: 'pointer',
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
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              )}
            </div>
          )}
        </main>

        {/* ─── Footer ─────────────────────────── */}
        <footer style={{
          marginTop: '48px',
          padding: '24px 0',
          borderTop: `1px solid ${colors.border}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}>
          <span style={{
            fontSize: '10px',
            color: colors.textTertiary,
            fontFamily: '"Courier New", monospace',
            letterSpacing: '0.08em',
          }}>
            photography-plan-generator · v1.2
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {/* 导入备份 */}
            <label style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              cursor: 'pointer',
              color: colors.textSecondary,
              fontFamily: '"Courier New", monospace',
              letterSpacing: '0.06em',
              transition: 'color 0.15s',
              padding: '4px 0',
            }}
              onMouseEnter={(e) => { e.currentTarget.style.color = colors.text; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = colors.textSecondary; }}
            >
              <Upload style={{ width: '12px', height: '12px' }} />
              导入备份
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={handleImport}
              />
            </label>

            {/* 导出备份 */}
            <button
              onClick={handleExport}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                cursor: 'pointer',
                color: colors.textSecondary,
                backgroundColor: 'transparent',
                border: 'none',
                fontFamily: '"Courier New", monospace',
                letterSpacing: '0.06em',
                padding: '4px 0',
                transition: 'color 0.15s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = colors.text; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = colors.textSecondary; }}
            >
              <Download style={{ width: '12px', height: '12px' }} />
              导出备份
            </button>

            <span style={{
              fontSize: '10px',
              fontWeight: '800',
              color: colors.text,
              fontFamily: '"Courier New", monospace',
              letterSpacing: '0.18em',
              border: `1.5px solid ${colors.text}`,
              padding: '4px 10px',
              textTransform: 'uppercase',
            }}>
              DRAFT
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
