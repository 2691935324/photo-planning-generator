'use client';

import { useEffect, useState, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Upload, X, Plus, Trash2, MapPin } from 'lucide-react';
import AmapPicker from '@/components/AmapPicker';
import RoutePlanner from '@/components/RoutePlanner';
import { cloudbaseStore } from '@/lib/cloudbaseStore';
import { PhotoPlan, ItineraryItem } from '@/types';
import { fileToBase64 } from '@/lib/exportImage';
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

export default function EditPlan({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [isMobile, setIsMobile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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
  const [existingPlan, setExistingPlan] = useState<PhotoPlan | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryItem[]>([]);
  const [mapPickerVisible, setMapPickerVisible] = useState(false);
  const [editingItineraryId, setEditingItineraryId] = useState<string | null>(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    loadPlan();
  }, []);

  const loadPlan = async () => {
    try {
      await cloudbaseStore.init();
      const planData = await cloudbaseStore.getPlan(params.id);
      if (!planData) {
        alert('未找到该拍摄计划');
        router.push('/');
        return;
      }
      setFormData({
        title: planData.title,
        style: planData.style,
        location: planData.location,
        inspiration: planData.inspiration,
        equipment: planData.equipment,
        shootDate: planData.shootDate,
        props: planData.props,
        poses: planData.poses,
      });
      setExampleImages(planData.exampleImages || []);
      setItinerary(planData.itinerary || []);
      setExistingPlan(planData);
    } catch (error) {
      console.error('Failed to load plan:', error);
      alert('加载失败，请重试');
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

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
    setSaving(true);
    try {
      await cloudbaseStore.init();
      const updatedPlan: PhotoPlan = {
        id: params.id,
        ...formData,
        exampleImages,
        itinerary: itinerary.filter((i) => i.time || i.location),
        sortOrder: existingPlan?.sortOrder ?? 0,
        coverImageIndex: existingPlan?.coverImageIndex,
        createdAt: existingPlan?.createdAt || new Date().toISOString(),
      };
      await cloudbaseStore.updatePlan(updatedPlan);
      // 强制整页刷新，确保详情页重新加载数据并触发天气查询
      window.location.href = `/plan/${params.id}`;
    } catch (error) {
      console.error('Failed to update plan:', error);
      alert('保存失败，请重试');
      setSaving(false);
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
              href={`/plan/${params.id}`}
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
                编辑拍摄计划
              </h1>
            </div>
          </div>
        </nav>

        {/* ─── Form (same structure as create) ─── */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>

          {/* 基本信息 */}
          <section>
            <div style={labelStyle}>
              <YellowBullet /> BASIC INFO
            </div>
            <div style={{ border }}>
              <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {[
                  { label: '拍摄主题', name: 'title', type: 'text', placeholder: '输入拍摄主题', required: true },
                  { label: '风格', name: 'style', type: 'text', placeholder: '例如：日系清新、复古胶片' },
                  { label: '地点', name: 'location', type: 'text', placeholder: '拍摄地点' },
                  { label: '拍摄时间', name: 'shootDate', type: 'datetime-local', placeholder: '', required: true },
                ].map((field) => (
                  <div key={field.name}>
                    <div style={labelStyle}>
                      {field.label} {field.required && <span style={{ color: '#e00', fontFamily: 'inherit', letterSpacing: '0' }}>*</span>}
                    </div>
                    <input
                      type={field.type}
                      name={field.name}
                      value={(formData as any)[field.name]}
                      onChange={handleInputChange}
                      style={inputStyle}
                      placeholder={field.placeholder}
                      required={field.required}
                      onFocus={(e) => { e.currentTarget.style.border = focusBorder; }}
                      onBlur={(e) => { e.currentTarget.style.border = border; }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 拍摄详情 */}
          <section>
            <div style={labelStyle}>
              <YellowBullet /> DETAILS
            </div>
            <div style={{ border }}>
              {[
                { label: '灵感', name: 'inspiration', rows: 3, placeholder: '描述拍摄灵感...' },
                { label: '器材', name: 'equipment', rows: 2, placeholder: '相机、镜头等器材' },
                { label: '道具', name: 'props', rows: 2, placeholder: '拍摄道具' },
                { label: '动作参考', name: 'poses', rows: 3, placeholder: '参考动作和姿势' },
              ].map((field, i, arr) => (
                <div
                  key={field.name}
                  style={{
                    padding: '20px 24px',
                    borderBottom: i < arr.length - 1 ? `1px solid ${colors.border}` : 'none',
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
                <span style={{ fontSize: '12px', color: colors.textSecondary, fontWeight: '600' }}>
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
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {itinerary.map((item, index) => (
                  <Fragment key={item.id}>
                  <div
                    style={{
                      border,
                      borderTop: index > 0 ? 'none' : border,
                      padding: '20px 24px',
                    }}
                  >
                    {/* 序号和删除 */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '14px',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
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

          {/* 提交按钮 */}
          <div style={{ display: 'flex', gap: '12px', paddingBottom: '48px' }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                flex: 1,
                padding: '14px 24px',
                backgroundColor: colors.text,
                color: colors.bg,
                fontWeight: '700',
                fontSize: '13px',
                border: 'none',
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.5 : 1,
                letterSpacing: '0.06em',
                transition: 'opacity 0.15s',
              }}
              onMouseEnter={(e) => { if (!saving) e.currentTarget.style.opacity = '0.85'; }}
              onMouseLeave={(e) => { if (!saving) e.currentTarget.style.opacity = '1'; }}
            >
              {saving ? 'SAVING...' : '保存修改'}
            </button>
            <Link
              href={`/plan/${params.id}`}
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
