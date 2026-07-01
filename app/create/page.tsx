'use client';

import { useState, useEffect, useRef, useCallback, Fragment, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Upload, X, Plus, Trash2, GripVertical, MapPin, Wand2, Image as ImageIcon, Download } from 'lucide-react';
import AmapPicker from '@/components/AmapPicker';
import RoutePlanner from '@/components/RoutePlanner';
import { cloudbaseStore } from '@/lib/cloudbaseStore';
import { PhotoPlan, ItineraryItem } from '@/types';
import { fileToBase64 } from '@/lib/exportImage';
import { saveDraft, loadDraft, clearDraft, DraftData } from '@/lib/draftStore';
import { colors, YellowBullet } from '@/lib/shared-styles';

const border = `1px solid ${colors.border}`;
const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '12px 16px',
  border,
  fontSize: '14px',
  color: colors.text,
  backgroundColor: '#ffffff',
  fontFamily: 'inherit',
  boxSizing: 'border-box',
  outline: 'none',
};
const textareaStyle: React.CSSProperties = {
  ...inputStyle,
  resize: 'vertical' as const,
  minHeight: '80px',
};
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
const focusBorder = `2px solid ${colors.text}`;

function CreatePlanContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateId = searchParams.get('template');
  const [isMobile, setIsMobile] = useState(false);
  const [loading, setLoading] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiImageCount, setAiImageCount] = useState(4);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiGeneratedImages, setAiGeneratedImages] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    style: '',
    location: '',
    inspiration: '',
    equipment: '',
    shootDate: '',
    props: '',
    poses: '',
  });
  const [exampleImages, setExampleImages] = useState<string[]>([]);
  const [imagesDropped, setImagesDropped] = useState(false);
  const [itinerary, setItinerary] = useState<ItineraryItem[]>([]);
  const [mapPickerVisible, setMapPickerVisible] = useState(false);
  const [editingItineraryId, setEditingItineraryId] = useState<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftCheckedRef = useRef(false); // ref 不受 StrictMode 双重渲染影响

  // ── 页面加载时检测草稿（仅一次） ──
  useEffect(() => {
    if (draftCheckedRef.current) return;
    draftCheckedRef.current = true;
    const draft = loadDraft();
    if (draft) {
      const hasContent =
        draft.title ||
        draft.style ||
        draft.location ||
        draft.inspiration ||
        draft.equipment ||
        draft.props ||
        draft.poses ||
        draft.shootDate;

      if (hasContent) {
        const shouldRestore = confirm(
          `检测到未完成的草稿（${new Date(draft.savedAt).toLocaleString('zh-CN')}），是否恢复？`
        );
        if (shouldRestore) {
          setFormData({
            title: draft.title || '',
            style: draft.style || '',
            location: draft.location || '',
            inspiration: draft.inspiration || '',
            equipment: draft.equipment || '',
            shootDate: draft.shootDate || '',
            props: draft.props || '',
            poses: draft.poses || '',
          });
          if (draft.exampleImages.length > 0) {
            setExampleImages(draft.exampleImages);
          }
          if (draft.imagesDropped) {
            setImagesDropped(true);
          }
          if (draft.itinerary?.length > 0) {
            setItinerary(draft.itinerary.map((item, idx) => ({
              ...item,
              id: `draft-${idx}`,
            })));
          }
        } else {
          clearDraft();
        }
      }
    }
  }, []);

  // ── 模板加载：从已有计划复制 ──
  useEffect(() => {
    if (!templateId) return;
    const loadTemplate = async () => {
      try {
        await cloudbaseStore.init();
        const template = await cloudbaseStore.getPlan(templateId);
        if (!template) {
          alert('模板计划未找到');
          return;
        }
        setFormData({
          title: template.title || '',
          style: template.style || '',
          location: template.location || '',
          inspiration: template.inspiration || '',
          equipment: template.equipment || '',
          shootDate: '', // 模板不复制拍摄时间
          props: template.props || '',
          poses: template.poses || '',
        });
        if (template.exampleImages.length > 0) {
          setExampleImages(template.exampleImages);
        }
        if (template.itinerary && template.itinerary.length > 0) {
          setItinerary(template.itinerary);
        }
        draftCheckedRef.current = true; // 跳过草稿恢复
      } catch (error) {
        console.error('Failed to load template:', error);
        alert('加载模板失败');
      }
    };
    loadTemplate();
  }, [templateId]);

  // ── 自动保存草稿（2 秒防抖） ──
  const debouncedSave = useCallback(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveDraft(formData, exampleImages, itinerary);
    }, 2000);
  }, [formData, exampleImages, itinerary]);

  // 表单变化触发自动保存（草稿恢复完成后再开始）
  useEffect(() => {
    if (!draftCheckedRef.current) return;
    debouncedSave();
  }, [formData, exampleImages, itinerary, debouncedSave]);

  // 页面卸载时立即保存
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveDraft(formData, exampleImages, itinerary);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [formData, exampleImages]);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const imagePromises = Array.from(files).map(file => fileToBase64(file));
      try {
        const base64Images = await Promise.all(imagePromises);
        setExampleImages((prev) => [...prev, ...base64Images]);
      } catch (error) {
        console.error('Failed to process images:', error);
        alert('图片处理失败，请重试');
      }
    }
  };

  const removeImage = (index: number) => {
    setExampleImages((prev) => prev.filter((_, i) => i !== index));
  };

  // ── AI 生成例图（Seedream API）──
  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) {
      alert('请输入图片描述文本');
      return;
    }
    setAiGenerating(true);
    setAiGeneratedImages([]);
    try {
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiPrompt.trim(),
          count: aiImageCount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '图片生成失败');
      }
      setAiGeneratedImages(data.images || []);
    } catch (error: any) {
      alert(error.message || '图片生成失败，请重试');
    }
    setAiGenerating(false);
  };

  const addGeneratedImage = (base64: string) => {
    setExampleImages((prev) => [...prev, base64]);
  };

  // ── 行程安排操作 ──
  const addItineraryItem = () => {
    setItinerary((prev) => [
      ...prev,
      { id: Date.now().toString(), time: '', location: '', activity: '' },
    ]);
  };
  const removeItineraryItem = (id: string) => {
    setItinerary((prev) => prev.filter((item) => item.id !== id));
  };
  const updateItineraryItem = (id: string, field: keyof ItineraryItem, value: string) => {
    setItinerary((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.shootDate) {
      alert('请填写拍摄主题和拍摄时间');
      return;
    }
    setLoading(true);
    try {
      await cloudbaseStore.init();
      const newPlan: PhotoPlan = {
        id: Date.now().toString(),
        ...formData,
        exampleImages,
        itinerary: itinerary.filter((i) => i.time || i.location), // 过滤空行程
        sortOrder: Date.now(),
        createdAt: new Date().toISOString(),
      };
      await cloudbaseStore.addPlan(newPlan);
      clearDraft();
      router.push(`/plan/${newPlan.id}`);
    } catch (error) {
      console.error('Failed to create plan:', error);
      alert('创建失败，请重试');
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#ffffff',
    }}>
      <div style={{
        maxWidth: '800px',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Link
              href="/"
              style={{ display: 'flex', alignItems: 'center', color: colors.textTertiary, padding: '4px' }}
              onMouseEnter={(e) => { e.currentTarget.style.color = colors.text; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = colors.textTertiary; }}
            >
              <ArrowLeft style={{ width: '20px', height: '20px' }} />
            </Link>
            <div>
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
                fontSize: isMobile ? '18px' : '22px',
                fontWeight: '800',
                color: colors.text,
                margin: 0,
                letterSpacing: '-0.01em',
              }}>
                创建拍摄计划{templateId ? '（模板复制）' : ''}
              </h1>
            </div>
          </div>
        </nav>

        {/* ─── Form ─────────────────────────────── */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>

        {/* 基本信息 */}
          <section>
            <div style={labelStyle}>
              <YellowBullet /> BASIC INFO
            </div>
            <div style={{
              border,
              padding: '24px',
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div>
                  <div style={{ ...labelStyle, marginBottom: '8px' }}>
                    拍摄主题 <span style={{ color: '#e00' }}>*</span>
                  </div>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    style={inputStyle}
                    placeholder="输入拍摄主题"
                    required
                    onFocus={(e) => { e.currentTarget.style.border = focusBorder; }}
                    onBlur={(e) => { e.currentTarget.style.border = border; }}
                  />
                </div>
                <div>
                  <div style={labelStyle}>风格</div>
                  <input
                    type="text"
                    name="style"
                    value={formData.style}
                    onChange={handleInputChange}
                    style={inputStyle}
                    placeholder="例如：日系清新、复古胶片"
                    onFocus={(e) => { e.currentTarget.style.border = focusBorder; }}
                    onBlur={(e) => { e.currentTarget.style.border = border; }}
                  />
                </div>
                <div>
                  <div style={labelStyle}>地点</div>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    style={inputStyle}
                    placeholder="拍摄地点"
                    onFocus={(e) => { e.currentTarget.style.border = focusBorder; }}
                    onBlur={(e) => { e.currentTarget.style.border = border; }}
                  />
                </div>
                <div>
                  <div style={labelStyle}>
                    拍摄时间 <span style={{ color: '#e00' }}>*</span>
                  </div>
                  <input
                    type="datetime-local"
                    name="shootDate"
                    value={formData.shootDate}
                    onChange={handleInputChange}
                    style={inputStyle}
                    required
                    onFocus={(e) => { e.currentTarget.style.border = focusBorder; }}
                    onBlur={(e) => { e.currentTarget.style.border = border; }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 拍摄详情 */}
          <section>
            <div style={labelStyle}>
              <YellowBullet /> DETAILS
            </div>
            <div style={{ border }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {[
                  { label: '灵感', name: 'inspiration', rows: 3, placeholder: '描述拍摄灵感...' },
                  { label: '器材', name: 'equipment', rows: 2, placeholder: '相机、镜头等器材' },
                  { label: '道具', name: 'props', rows: 2, placeholder: '拍摄道具' },
                  { label: '动作参考', name: 'poses', rows: 3, placeholder: '参考动作和姿势' },
                ].map((field, i) => (
                  <div
                    key={field.name}
                    style={{
                      padding: '20px 24px',
                      borderBottom: i < 3 ? `1px solid ${colors.border}` : 'none',
                    }}
                  >
                    <div style={labelStyle}>{field.label}</div>
                    <textarea
                      name={field.name}
                      value={(formData as any)[field.name]}
                      onChange={handleInputChange}
                      rows={field.rows}
                      style={textareaStyle}
                      placeholder={field.placeholder}
                      onFocus={(e) => { e.currentTarget.style.border = focusBorder; }}
                      onBlur={(e) => { e.currentTarget.style.border = border; }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 例图上传 */}
          <section>
            <div style={labelStyle}>
              <YellowBullet /> UPLOAD IMAGES
            </div>
            <div style={{ border, padding: '24px' }}>
              <label style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                minHeight: '120px',
                border: `2px dashed ${colors.border}`,
                cursor: 'pointer',
                backgroundColor: '#fafafa',
                transition: 'border-color 0.15s',
                boxSizing: 'border-box',
                padding: '24px',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = colors.text; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = colors.border; }}
              >
                <input
                  type="file"
                  style={{ display: 'none' }}
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                />
                <Upload style={{ width: '28px', height: '28px', marginBottom: '12px', color: colors.textTertiary }} />
                <span style={{
                  fontSize: '12px',
                  color: colors.textSecondary,
                  fontWeight: '600',
                }}>
                  <span style={{ color: colors.text, fontWeight: '800' }}>点击上传</span> 或拖拽图片到这里
                </span>
                <span style={{ fontSize: '11px', color: colors.textTertiary, marginTop: '4px' }}>
                  支持多张图片上传
                </span>
              </label>

              {exampleImages.length > 0 && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
                  gap: '12px',
                  marginTop: '16px',
                }}>
                  {exampleImages.map((image, index) => (
                    <div key={index} style={{ position: 'relative' }}>
                      <img
                        src={image}
                        alt={`Example ${index + 1}`}
                        style={{
                          width: '100%',
                          aspectRatio: '1',
                          objectFit: 'cover',
                          display: 'block',
                          border: `1px solid ${colors.border}`,
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        style={{
                          position: 'absolute',
                          top: '4px',
                          right: '4px',
                          padding: '2px',
                          backgroundColor: colors.text,
                          color: colors.bg,
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <X style={{ width: '12px', height: '12px' }} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 行程安排 */}
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <div style={labelStyle}>
                <YellowBullet /> ITINERARY
              </div>
              <button
                type="button"
                onClick={addItineraryItem}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 10px',
                  backgroundColor: 'transparent',
                  color: colors.textSecondary,
                  border: `1px solid ${colors.border}`,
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
                  e.currentTarget.style.color = colors.textSecondary;
                }}
              >
                <Plus style={{ width: '12px', height: '12px' }} />
                添加行程
              </button>
            </div>

            {itinerary.length === 0 ? (
              <div style={{
                border: `2px dashed ${colors.border}`,
                padding: '32px',
                textAlign: 'center',
                color: colors.textTertiary,
                fontSize: '12px',
              }}>
                暂无行程安排，点击"添加行程"来规划拍摄顺序
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                {itinerary.map((item, index) => (
                  <Fragment key={item.id}>
                  <div
                    style={{
                      border,
                      borderTop: index > 0 ? 'none' : border,
                      padding: '20px 24px',
                      position: 'relative',
                    }}
                  >
                    {/* 序号和删除 */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '14px',
                    }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}>
                        <span style={{
                          width: '22px',
                          height: '22px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: colors.text,
                          color: colors.bg,
                          fontSize: '10px',
                          fontWeight: '800',
                          fontFamily: '"Courier New", monospace',
                        }}>
                          {index + 1}
                        </span>
                        <span style={{
                          fontSize: '9px',
                          fontWeight: '700',
                          color: colors.textTertiary,
                          fontFamily: '"Courier New", monospace',
                          letterSpacing: '0.08em',
                        }}>
                          STOP {index + 1}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItineraryItem(item.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '2px',
                          backgroundColor: 'transparent',
                          color: colors.textTertiary,
                          border: 'none',
                          cursor: 'pointer',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.color = '#e00'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.color = colors.textTertiary; }}
                      >
                        <Trash2 style={{ width: '14px', height: '14px' }} />
                      </button>
                    </div>

                    {/* 时间 + 地点（同行） */}
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '100px 1fr',
                      gap: '12px',
                      marginBottom: '12px',
                    }}>
                      <div>
                        <div style={{
                          fontSize: '9px',
                          fontWeight: '700',
                          color: colors.textTertiary,
                          fontFamily: '"Courier New", monospace',
                          letterSpacing: '0.08em',
                          marginBottom: '4px',
                        }}>
                          TIME
                        </div>
                        <input
                          type="time"
                          value={item.time}
                          onChange={(e) => updateItineraryItem(item.id, 'time', e.target.value)}
                          style={{ ...inputStyle, padding: '8px 12px', fontSize: '13px' }}
                          onFocus={(e) => { e.currentTarget.style.border = focusBorder; }}
                          onBlur={(e) => { e.currentTarget.style.border = border; }}
                        />
                      </div>
                      <div>
                        <div style={{
                          fontSize: '9px',
                          fontWeight: '700',
                          color: colors.textTertiary,
                          fontFamily: '"Courier New", monospace',
                          letterSpacing: '0.08em',
                          marginBottom: '4px',
                        }}>
                          LOCATION
                        </div>
                        <div style={{ display: 'flex', gap: '0' }}>
                          <input
                            type="text"
                            value={item.location}
                            onChange={(e) => updateItineraryItem(item.id, 'location', e.target.value)}
                            placeholder="该时段拍摄地点"
                            style={{ ...inputStyle, padding: '8px 12px', fontSize: '13px', flex: 1, borderRight: 'none' }}
                            onFocus={(e) => { e.currentTarget.style.border = focusBorder; }}
                            onBlur={(e) => { e.currentTarget.style.border = border; }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItineraryId(item.id);
                              setMapPickerVisible(true);
                            }}
                            title="地图选点"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '38px',
                              flexShrink: 0,
                              backgroundColor: 'transparent',
                              color: colors.textTertiary,
                              border,
                              borderLeft: 'none',
                              cursor: 'pointer',
                              transition: 'all 0.15s',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = colors.text;
                              e.currentTarget.style.backgroundColor = '#f8f8f8';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = colors.textTertiary;
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                          >
                            <MapPin style={{ width: '14px', height: '14px' }} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 活动内容 */}
                    <div style={{ marginBottom: '10px' }}>
                      <div style={{
                        fontSize: '9px',
                        fontWeight: '700',
                        color: colors.textTertiary,
                        fontFamily: '"Courier New", monospace',
                        letterSpacing: '0.08em',
                        marginBottom: '4px',
                      }}>
                        ACTIVITY
                      </div>
                      <textarea
                        value={item.activity}
                        onChange={(e) => updateItineraryItem(item.id, 'activity', e.target.value)}
                        placeholder="拍摄内容、创作方向..."
                        rows={2}
                        style={{ ...textareaStyle, minHeight: '52px', fontSize: '13px' }}
                        onFocus={(e) => { e.currentTarget.style.border = focusBorder; }}
                        onBlur={(e) => { e.currentTarget.style.border = border; }}
                      />
                    </div>
                  </div>
                  {index < itinerary.length - 1 && (
                    <RoutePlanner
                      from={item.location}
                      to={itinerary[index + 1].location}
                      index={index + 1}
                    />
                  )}
                  </Fragment>
                ))}
              </div>
            )}
          </section>

          {/* 草稿状态提示 */}
          {imagesDropped && (
            <div style={{
              padding: '10px 16px',
              backgroundColor: '#FFF9E6',
              border: `1px solid #E6C840`,
              fontSize: '11px',
              color: '#8B7300',
              fontFamily: '"Courier New", monospace',
              letterSpacing: '0.04em',
            }}>
              ⚠ 草稿中例图因体积过大未保存，请重新上传
            </div>
          )}

          {/* ── AI 生成例图 ───────────────────── */}
          <section>
            <div style={labelStyle}>
              <YellowBullet /> AI GENERATE IMAGES
            </div>
            <div style={{ border, padding: '24px' }}>
              {/* 提示词输入 */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{
                  fontSize: '10px',
                  fontWeight: '600',
                  color: colors.textSecondary,
                  marginBottom: '6px',
                  letterSpacing: '0.04em',
                }}>
                  描述你想要的例图画面
                </div>
                <textarea
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder={`例如：一个穿白色连衣裙的女孩站在樱花树下，阳光透过花瓣洒落，日系清新风格，柔光效果，全身构图`}
                  rows={3}
                  style={{
                    ...textareaStyle,
                    minHeight: '72px',
                    fontSize: '13px',
                  }}
                  onFocus={(e) => { e.currentTarget.style.border = focusBorder; }}
                  onBlur={(e) => { e.currentTarget.style.border = border; }}
                />
              </div>

              {/* 生成数量选择 + 按钮 */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                marginBottom: '20px',
                flexWrap: 'wrap',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{
                    fontSize: '10px',
                    fontWeight: '600',
                    color: colors.textSecondary,
                    letterSpacing: '0.04em',
                  }}>
                    生成数量
                  </span>
                  {[1, 2, 3, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setAiImageCount(n)}
                      style={{
                        width: '28px',
                        height: '28px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '11px',
                        fontWeight: aiImageCount === n ? '700' : '500',
                        fontFamily: '"Courier New", monospace',
                        border: aiImageCount === n ? `2px solid ${colors.text}` : `1px solid ${colors.border}`,
                        backgroundColor: aiImageCount === n ? colors.text : '#ffffff',
                        color: aiImageCount === n ? colors.bg : colors.textSecondary,
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAIGenerate}
                  disabled={aiGenerating}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '10px 20px',
                    backgroundColor: aiGenerating ? '#ccc' : '#7C3AED',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                    fontWeight: '600',
                    fontFamily: 'inherit',
                    cursor: aiGenerating ? 'not-allowed' : 'pointer',
                    transition: 'opacity 0.15s',
                  }}
                  onMouseEnter={e => { if (!aiGenerating) (e.currentTarget as HTMLElement).style.opacity = '0.85'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1'; }}
                >
                  <Wand2 style={{ width: '14px', height: '14px' }} />
                  {aiGenerating ? '生成中...' : '生成 AI 例图'}
                </button>
              </div>

              {/* 生成中加载状态 */}
              {aiGenerating && (
                <div style={{
                  padding: '32px',
                  textAlign: 'center',
                  border: `2px dashed ${colors.border}`,
                }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    border: `3px solid ${colors.border}`,
                    borderTopColor: colors.accent,
                    borderRadius: '50%',
                    margin: '0 auto 12px',
                    animation: 'spin 0.8s linear infinite',
                  }} />
                  <span style={{
                    fontSize: '12px',
                    color: colors.textSecondary,
                    fontWeight: '600',
                  }}>
                    AI 正在生成图片...
                  </span>
                  <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                </div>
              )}

              {/* 生成结果 */}
              {aiGeneratedImages.length > 0 && (
                <div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '12px',
                  }}>
                    <span style={{
                      fontSize: '10px',
                      fontWeight: '600',
                      color: colors.textSecondary,
                      letterSpacing: '0.04em',
                    }}>
                      生成结果 · 点击图片添加到例图
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        aiGeneratedImages.forEach((img, idx) => {
                          const a = document.createElement('a');
                          a.href = img;
                          a.download = `AI例图_${idx + 1}.png`;
                          a.click();
                        });
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '4px 10px',
                        fontSize: '10px',
                        fontWeight: '600',
                        fontFamily: 'inherit',
                        color: colors.textSecondary,
                        backgroundColor: 'transparent',
                        border: `1px solid ${colors.border}`,
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLElement).style.borderColor = colors.text;
                        (e.currentTarget as HTMLElement).style.color = colors.text;
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLElement).style.borderColor = colors.border;
                        (e.currentTarget as HTMLElement).style.color = colors.textSecondary;
                      }}
                    >
                      <Download style={{ width: '10px', height: '10px' }} />
                      全部下载
                    </button>
                  </div>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile
                      ? 'repeat(2, 1fr)'
                      : `repeat(${Math.min(aiGeneratedImages.length, 4)}, 1fr)`,
                    gap: '12px',
                  }}>
                    {aiGeneratedImages.map((img, idx) => (
                      <div
                        key={idx}
                        style={{
                          position: 'relative',
                          border: `2px solid ${colors.border}`,
                          transition: 'all 0.2s',
                          overflow: 'hidden',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = '#7C3AED';
                          e.currentTarget.style.transform = 'scale(1.02)';
                          const overlay = e.currentTarget.querySelector('.ai-img-overlay') as HTMLElement;
                          if (overlay) overlay.style.opacity = '1';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = colors.border;
                          e.currentTarget.style.transform = 'scale(1)';
                          const overlay = e.currentTarget.querySelector('.ai-img-overlay') as HTMLElement;
                          if (overlay) overlay.style.opacity = '0';
                        }}
                      >
                        <img
                          src={img}
                          alt={`AI 生成 ${idx + 1}`}
                          style={{
                            width: '100%',
                            aspectRatio: '1',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                        {/* hover 遮罩：两个操作按钮 */}
                        <div
                          className="ai-img-overlay"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: 'rgba(0,0,0,0.35)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            opacity: 0,
                            transition: 'opacity 0.2s',
                          }}
                        >
                          {/* 添加到例图 */}
                          <button
                            type="button"
                            onClick={() => addGeneratedImage(img)}
                            title="添加到例图"
                            style={{
                              width: '36px',
                              height: '36px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: '#7C3AED',
                              border: 'none',
                              borderRadius: '50%',
                              cursor: 'pointer',
                            }}
                          >
                            <Plus style={{ width: '16px', height: '16px', color: '#fff' }} />
                          </button>
                          {/* 下载图片 */}
                          <button
                            type="button"
                            onClick={() => {
                              const a = document.createElement('a');
                              a.href = img;
                              a.download = `AI例图_${idx + 1}.png`;
                              a.click();
                            }}
                            title="下载图片"
                            style={{
                              width: '36px',
                              height: '36px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: '#ffffff',
                              border: 'none',
                              borderRadius: '50%',
                              cursor: 'pointer',
                            }}
                          >
                            <Download style={{ width: '16px', height: '16px', color: '#111' }} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 无结果提示 */}
              {!aiGenerating && aiGeneratedImages.length === 0 && !aiPrompt && (
                <div style={{
                  padding: '24px',
                  textAlign: 'center',
                  border: `2px dashed ${colors.border}`,
                  color: colors.textTertiary,
                  fontSize: '11px',
                  lineHeight: '1.8',
                }}>
                  <ImageIcon style={{ width: '24px', height: '24px', marginBottom: '8px', opacity: 0.3 }} />
                  <div>输入提示词描述你想要的画面</div>
                  <div>AI 将为你生成拍摄参考例图</div>
                </div>
              )}
            </div>
          </section>

          {/* 提交按钮 */}
          <div style={{ display: 'flex', gap: '12px', paddingBottom: '48px' }}>
            <button
              type="submit"
              disabled={loading}
              style={{
                flex: 1,
                padding: '14px 24px',
                backgroundColor: colors.text,
                color: colors.bg,
                fontWeight: '700',
                fontSize: '13px',
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.5 : 1,
                letterSpacing: '0.06em',
                transition: 'opacity 0.15s',
              }}
              onMouseEnter={(e) => { if (!loading) e.currentTarget.style.opacity = '0.85'; }}
              onMouseLeave={(e) => { if (!loading) e.currentTarget.style.opacity = '1'; }}
            >
              {loading ? 'CREATING...' : '创建拍摄计划'}
            </button>
            <Link
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '14px 24px',
                backgroundColor: '#ffffff',
                color: colors.textSecondary,
                border: `1px solid ${colors.border}`,
                fontWeight: '600',
                fontSize: '13px',
                textDecoration: 'none',
                letterSpacing: '0.04em',
                transition: 'border-color 0.15s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = colors.text; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = colors.border; }}
            >
              取消
            </Link>
          </div>
        </form>
      </div>

      {/* 地图选点弹窗 */}
      <AmapPicker
        visible={mapPickerVisible}
        onClose={() => {
          setMapPickerVisible(false);
          setEditingItineraryId(null);
        }}
        onSelect={(address) => {
          if (editingItineraryId) {
            updateItineraryItem(editingItineraryId, 'location', address);
          }
          setMapPickerVisible(false);
          setEditingItineraryId(null);
        }}
        initialAddress={
          editingItineraryId
            ? itinerary.find((i) => i.id === editingItineraryId)?.location || ''
            : ''
        }
      />
    </div>
  );
}

export default function CreatePlan() {
  return (
    <Suspense fallback={
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '14px',
        color: '#888888',
      }}>
        Loading…
      </div>
    }>
      <CreatePlanContent />
    </Suspense>
  );
}
