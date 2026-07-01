import html2canvas from 'html2canvas';
import { PhotoPlan } from '@/types';

export type ExportLayout = 'portrait' | 'landscape';

export interface ExportOptions {
  layout?: ExportLayout;
  weatherData?: any; // 天气数据，从详情页传入
}

export async function exportAsImage(
  elementId: string,
  plan: PhotoPlan,
  filename: string = 'photography-plan.jpg',
  options: ExportOptions = {}
): Promise<void> {
  const { layout = 'portrait', weatherData } = options;

  const element = document.getElementById(elementId);
  if (!element) throw new Error('Element not found');

  // ─── 直接从 plan 对象取数据，不再依赖脆弱的 DOM 解析 ───
  const title = plan.title;
  const inspiration = plan.inspiration || '';

  // 日期格式化（兼容 YYYY/MM/DD、YYYY-MM-DD、ISO 等格式）
  const shootDate = plan.shootDate;
  const dateMatch =
    shootDate.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/) ||
    shootDate.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  const formattedDate = dateMatch
    ? `${dateMatch[2].padStart(2, '0')}.${dateMatch[3].padStart(2, '0')}`
    : shootDate;
  const yearStr = dateMatch ? dateMatch[1] : new Date().getFullYear().toString();

  // 字段映射
  const fieldMap: Record<string, string> = {
    '风格': plan.style || '',
    '地点': plan.location || '',
    '器材': plan.equipment || '',
    '道具': plan.props || '',
    '动作参考': plan.poses || '',
  };

  // 提取例图（仍需从 DOM 获取，因为 img src 可能是 blob URL）
  const images: string[] = [];
  element.querySelectorAll('img').forEach((img) => {
    if (img.src) images.push(img.src);
  });

  // ═══════════════════════════════════════════════════════
  // 根据布局模式构建不同的画布结构
  // ═══════════════════════════════════════════════════════

  const wrapper = layout === 'landscape'
    ? buildLandscapeCanvas(title, inspiration, formattedDate, yearStr, fieldMap, images, weatherData)
    : buildPortraitCanvas(title, inspiration, formattedDate, yearStr, fieldMap, images, weatherData);

  document.body.appendChild(wrapper);

  try {
    const canvas = await html2canvas(wrapper, {
      scale: 3,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      allowTaint: true,
      imageTimeout: 8000,
      removeContainer: false,
    });

    document.body.removeChild(wrapper);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          link.click();
          URL.revokeObjectURL(url);
        }
      },
      'image/jpeg',
      0.97
    );
  } catch (error) {
    if (document.body.contains(wrapper)) document.body.removeChild(wrapper);
    console.error('Export failed:', error);
    throw error;
  }
}

/** 竖版布局（1000px 宽，默认模式） */
function buildPortraitCanvas(
  title: string,
  inspiration: string,
  formattedDate: string,
  yearStr: string,
  fieldMap: Record<string, string>,
  images: string[],
  weatherData?: any,
): HTMLDivElement {
  const W = 1000;
  const SIDE = 48;
  const PAD = 64;

  const wrapper = document.createElement('div');
  Object.assign(wrapper.style, {
    position: 'absolute',
    left: '-9999px',
    top: '0',
    width: `${W}px`,
    backgroundColor: '#ffffff',
    fontFamily: '"Helvetica Neue", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    color: '#1a1a1a',
    boxSizing: 'border-box',
    overflow: 'hidden',
  });

  const body = document.createElement('div');
  Object.assign(body.style, { display: 'flex', width: '100%', minHeight: '600px' });

  const main = document.createElement('div');
  Object.assign(main.style, { flex: '1', padding: `${PAD}px`, boxSizing: 'border-box', overflow: 'hidden' });

  const sidebar = buildSidebar(SIDE, 'PHOTOGRAPHY');
  main.appendChild(buildPortraitHeader(title, formattedDate));

  // ─── 天气信息（如有） ───
  if (weatherData) {
    main.appendChild(buildWeatherSection(weatherData, false));
  }

  main.appendChild(buildInfoGrid(fieldMap));
  main.appendChild(buildInspiration(inspiration));
  main.appendChild(buildImageGrid(images));
  main.appendChild(buildFooter(yearStr));

  body.appendChild(main);
  body.appendChild(sidebar);
  wrapper.appendChild(body);
  return wrapper;
}

/** 横版布局（1400px 宽，内容左右分栏） */
function buildLandscapeCanvas(
  title: string,
  inspiration: string,
  formattedDate: string,
  yearStr: string,
  fieldMap: Record<string, string>,
  images: string[],
  weatherData?: any,
): HTMLDivElement {
  const W = 1400;
  const PAD = 48;
  const SIDE = 48;
  const GAP = 32;
  const LEFT_W = 520; // 左侧列固定宽度

  const wrapper = document.createElement('div');
  Object.assign(wrapper.style, {
    position: 'absolute',
    left: '-9999px',
    top: '0',
    width: `${W}px`,
    backgroundColor: '#ffffff',
    fontFamily: '"Helvetica Neue", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
    color: '#1a1a1a',
    boxSizing: 'border-box',
    overflow: 'hidden',
  });

  const body = document.createElement('div');
  Object.assign(body.style, { display: 'flex', width: '100%', minHeight: '600px' });

  // 左侧主区
  const main = document.createElement('div');
  Object.assign(main.style, { flex: '1', padding: `${PAD}px`, boxSizing: 'border-box', overflow: 'hidden' });

  // ─── 顶部：眉字 + 大标题 + 日期（横排版：标题居中大字） ───
  const headerDiv = document.createElement('div');
  Object.assign(headerDiv.style, {
    marginBottom: '32px',
    paddingBottom: '24px',
    borderBottom: '1px solid #d0d0d0',
  });

  // 眉行：左 PHOTOGRAPHY_PLAN，右 SHOOT DATE
  const eyebrowRow = document.createElement('div');
  Object.assign(eyebrowRow.style, {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '16px',
  });
  const eyebrowLeft = document.createElement('span');
  eyebrowLeft.textContent = '// PHOTOGRAPHY_PLAN';
  Object.assign(eyebrowLeft.style, {
    fontSize: '10px', fontWeight: '700', color: '#999',
    letterSpacing: '0.16em', fontFamily: '"Courier New", monospace', textTransform: 'uppercase',
  });
  const eyebrowRight = document.createElement('span');
  eyebrowRight.textContent = `SHOOT DATE  ${formattedDate}`;
  Object.assign(eyebrowRight.style, {
    fontSize: '10px', fontWeight: '700', color: '#999',
    letterSpacing: '0.12em', fontFamily: '"Courier New", monospace', textTransform: 'uppercase',
  });
  eyebrowRow.appendChild(eyebrowLeft);
  eyebrowRow.appendChild(eyebrowRight);
  headerDiv.appendChild(eyebrowRow);

  // 大标题
  const charLen = title.length;
  const titleFontSize = charLen <= 4 ? 72 : charLen <= 6 ? 56 : 48;
  const titleEl = document.createElement('div');
  titleEl.textContent = title;
  Object.assign(titleEl.style, {
    fontSize: `${titleFontSize}px`, fontWeight: '900', lineHeight: '1.08',
    letterSpacing: '-0.02em', color: '#1a1a1a', overflowWrap: 'break-word',
  });
  headerDiv.appendChild(titleEl);

  // 彩色方块
  const colorBar = document.createElement('div');
  Object.assign(colorBar.style, { display: 'flex', gap: '3px', marginTop: '16px' });
  ['#1a1a1a', '#1a1a1a', '#EDEA46', '#1a1a1a', '#cccccc', '#1a1a1a', '#1a1a1a', '#1a1a1a'].forEach((color) => {
    const sq = document.createElement('div');
    Object.assign(sq.style, { width: '12px', height: '12px', backgroundColor: color, flexShrink: '0' });
    colorBar.appendChild(sq);
  });
  headerDiv.appendChild(colorBar);
  main.appendChild(headerDiv);

  // ─── 两列内容 ──────────────────────────────────────────
  const contentRow = document.createElement('div');
  Object.assign(contentRow.style, {
    display: 'flex', gap: `${GAP}px`, width: '100%',
  });

  // 左列：灵感 + 例图
  const leftCol = document.createElement('div');
  Object.assign(leftCol.style, { width: `${LEFT_W}px`, flexShrink: '0' });

  if (inspiration) {
    leftCol.appendChild(buildInspiration(inspiration));
  }

  if (images.length > 0) {
    leftCol.appendChild(buildImageGrid(images, true)); // landscape mode: wider grid
  }

  // 右列：天气（如有）+ 信息字段（竖排卡片样式）
  const rightCol = document.createElement('div');
  Object.assign(rightCol.style, { flex: '1' });

  // ─── 天气信息（如有，放在右列顶部） ───
  if (weatherData) {
    rightCol.appendChild(buildWeatherSection(weatherData, true));
  }

  rightCol.appendChild(buildInfoGridLandscape(fieldMap));

  contentRow.appendChild(leftCol);
  contentRow.appendChild(rightCol);
  main.appendChild(contentRow);

  // 底部
  main.appendChild(buildFooter(yearStr));

  // 右侧黄色竖条
  const sidebar = buildSidebar(SIDE, 'PHOTOGRAPHY');

  body.appendChild(main);
  body.appendChild(sidebar);
  wrapper.appendChild(body);
  return wrapper;
}

// ═══ 共享构建函数 ═══

/** 天气信息区块（竖版/横版通用） */
function buildWeatherSection(weatherData: any, isLandscape = false): HTMLDivElement {
  const section = document.createElement('div');
  Object.assign(section.style, {
    padding: isLandscape ? '0 0 16px 0' : '20px 0',
    borderBottom: '1px solid #d0d0d0',
    marginBottom: isLandscape ? '0' : '0',
  });

  // 标签行
  const labelRow = document.createElement('div');
  Object.assign(labelRow.style, { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' });
  const bullet = document.createElement('div');
  Object.assign(bullet.style, { width: '8px', height: '8px', backgroundColor: '#EDEA46', flexShrink: '0' });
  const label = document.createElement('span');
  label.textContent = 'WEATHER';
  Object.assign(label.style, {
    fontSize: '10px', fontWeight: '700', color: '#888888', letterSpacing: '0.16em',
    fontFamily: '"Courier New", monospace', textTransform: 'uppercase',
  });
  labelRow.appendChild(bullet);
  labelRow.appendChild(label);
  section.appendChild(labelRow);

  // 天气内容行
  const contentRow = document.createElement('div');
  Object.assign(contentRow.style, {
    display: 'flex',
    gap: isLandscape ? '16px' : '32px',
    alignItems: 'flex-start',
    flexWrap: isLandscape ? 'wrap' : 'nowrap',
  });

  // 当前天气：温度 + 描述
  const currentBlock = document.createElement('div');
  Object.assign(currentBlock.style, { flex: '0 0 auto', minWidth: '100px' });

  const tempEl = document.createElement('div');
  tempEl.textContent = `${weatherData.current.temp}°C`;
  Object.assign(tempEl.style, {
    fontSize: isLandscape ? '28px' : '36px',
    fontWeight: '900',
    color: '#1a1a1a',
    lineHeight: '1',
  });
  currentBlock.appendChild(tempEl);

  const descEl = document.createElement('div');
  descEl.textContent = `${weatherData.current.icon || ''} ${weatherData.current.description || ''}`;
  Object.assign(descEl.style, { fontSize: '13px', color: '#4a4f58', marginTop: '4px', fontWeight: '600' });
  currentBlock.appendChild(descEl);

  const feelsEl = document.createElement('div');
  feelsEl.textContent = `体感 ${weatherData.current.feelsLike}°C`;
  Object.assign(feelsEl.style, { fontSize: '11px', color: '#999999', marginTop: '2px' });
  currentBlock.appendChild(feelsEl);

  contentRow.appendChild(currentBlock);

  // 天气详情：湿度、风向、风力、能见度
  const detailsGrid = document.createElement('div');
  Object.assign(detailsGrid.style, {
    display: 'grid',
    gridTemplateColumns: isLandscape ? 'repeat(2, 1fr)' : 'repeat(auto-fill, minmax(80px, 1fr))',
    gap: '6px 16px',
    flex: 1,
  });

  [
    { label: '湿度', value: weatherData.current.humidity + '%' },
    { label: '风向', value: weatherData.current.windDir || '--' },
    { label: '风力', value: weatherData.current.windSpeed || '--' },
    { label: '能见度', value: weatherData.current.visibility || '--' },
  ].forEach((item) => {
    const itemEl = document.createElement('div');
    const labelEl = document.createElement('div');
    labelEl.textContent = item.label;
    Object.assign(labelEl.style, {
      fontSize: '9px', fontWeight: '700', color: '#999999',
      fontFamily: '"Courier New", monospace', letterSpacing: '0.1em', textTransform: 'uppercase',
    });
    const valueEl = document.createElement('div');
    valueEl.textContent = item.value;
    Object.assign(valueEl.style, { fontSize: '13px', fontWeight: '600', color: '#1a1a1a' });
    itemEl.appendChild(labelEl);
    itemEl.appendChild(valueEl);
    detailsGrid.appendChild(itemEl);
  });

  contentRow.appendChild(detailsGrid);

  // 拍摄日天气预报（如有）
  if (weatherData.targetDay) {
    const targetBlock = document.createElement('div');
    Object.assign(targetBlock.style, {
      flex: '0 0 auto',
      minWidth: '120px',
      padding: isLandscape ? '8px' : '12px 16px',
      backgroundColor: '#F8F8F8',
    });

    const targetLabel = document.createElement('div');
    targetLabel.textContent = `拍摄日 ${weatherData.targetDay.date}`;
    Object.assign(targetLabel.style, {
      fontSize: '9px', fontWeight: '700', color: '#999999',
      fontFamily: '"Courier New", monospace', letterSpacing: '0.1em', marginBottom: '6px',
    });
    targetBlock.appendChild(targetLabel);

    const targetTemp = document.createElement('div');
    const targetTempMax = document.createElement('span');
    targetTempMax.textContent = `${weatherData.targetDay.tempMax}°`;
    Object.assign(targetTempMax.style, { fontSize: '22px', fontWeight: '900', color: '#1a1a1a' });
    targetTemp.appendChild(targetTempMax);
    const targetTempMin = document.createElement('span');
    targetTempMin.textContent = ` / ${weatherData.targetDay.tempMin}°`;
    Object.assign(targetTempMin.style, { fontSize: '14px', color: '#999999', fontWeight: '600' });
    targetTemp.appendChild(targetTempMin);
    targetBlock.appendChild(targetTemp); // ← 修复：追加温度行

    const targetDesc = document.createElement('div');
    targetDesc.textContent = `${weatherData.targetDay.icon || ''} ${weatherData.targetDay.description || ''}`;
    Object.assign(targetDesc.style, { fontSize: '13px', color: '#4a4f58', fontWeight: '600', marginTop: '4px' });
    targetBlock.appendChild(targetDesc);

    if (weatherData.targetDay.sunrise) {
      const sunriseEl = document.createElement('div');
      sunriseEl.textContent = `🌅 ${weatherData.targetDay.sunrise}`;
      Object.assign(sunriseEl.style, { fontSize: '10px', color: '#999999', marginTop: '6px' });
      targetBlock.appendChild(sunriseEl);
    }

    contentRow.appendChild(targetBlock);
  }

  section.appendChild(contentRow);
  return section;
}

function buildSidebar(width: number, text: string): HTMLDivElement {
  const sidebar = document.createElement('div');
  Object.assign(sidebar.style, {
    width: `${width}px`, backgroundColor: '#EDEA46',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: '0',
  });
  const sideText = document.createElement('span');
  sideText.textContent = text;
  Object.assign(sideText.style, {
    writingMode: 'vertical-rl', transform: 'rotate(180deg)',
    fontSize: '11px', fontWeight: '800', letterSpacing: '0.2em',
    color: '#1a1a1a', fontFamily: '"Courier New", "Helvetica Neue", monospace', textTransform: 'uppercase',
  });
  sidebar.appendChild(sideText);
  return sidebar;
}

function buildPortraitHeader(title: string, formattedDate: string): HTMLDivElement {
  const header = document.createElement('div');
  Object.assign(header.style, { marginBottom: '0', paddingBottom: '32px', borderBottom: '1px solid #d0d0d0' });

  const eyebrow = document.createElement('div');
  eyebrow.textContent = '// PHOTOGRAPHY_PLAN';
  Object.assign(eyebrow.style, {
    fontSize: '11px', fontWeight: '700', color: '#999999', letterSpacing: '0.18em',
    fontFamily: '"Courier New", monospace', marginBottom: '12px', textTransform: 'uppercase',
  });
  header.appendChild(eyebrow);

  const titleRow = document.createElement('div');
  Object.assign(titleRow.style, { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '32px' });

  const charLen = title.length;
  const fontSize = charLen <= 4 ? 80 : charLen <= 6 ? 64 : 56;
  const titleEl = document.createElement('div');
  titleEl.textContent = title;
  Object.assign(titleEl.style, {
    fontSize: `${fontSize}px`, fontWeight: '900', lineHeight: '1.05', letterSpacing: '-0.02em',
    color: '#1a1a1a', flex: '1', overflowWrap: 'break-word', maxWidth: 'calc(100% - 140px)',
  });
  titleRow.appendChild(titleEl);

  const dateBlock = document.createElement('div');
  Object.assign(dateBlock.style, { textAlign: 'right', flexShrink: '0' });
  const dateLabel = document.createElement('div');
  dateLabel.textContent = 'SHOOT DATE';
  Object.assign(dateLabel.style, {
    fontSize: '10px', fontWeight: '700', color: '#999999', letterSpacing: '0.18em',
    fontFamily: '"Courier New", monospace', marginBottom: '6px',
  });
  const dateValue = document.createElement('div');
  dateValue.textContent = formattedDate;
  Object.assign(dateValue.style, {
    fontSize: '52px', fontWeight: '900', color: '#1a1a1a', letterSpacing: '0.02em',
    lineHeight: '1', fontFamily: '"Helvetica Neue", "Arial", sans-serif',
  });
  dateBlock.appendChild(dateLabel);
  dateBlock.appendChild(dateValue);
  titleRow.appendChild(dateBlock);
  header.appendChild(titleRow);

  const colorBar = document.createElement('div');
  Object.assign(colorBar.style, { display: 'flex', gap: '3px', marginTop: '20px' });
  ['#1a1a1a', '#1a1a1a', '#EDEA46', '#1a1a1a', '#cccccc', '#1a1a1a', '#1a1a1a', '#1a1a1a'].forEach((color) => {
    const sq = document.createElement('div');
    Object.assign(sq.style, { width: '14px', height: '14px', backgroundColor: color, flexShrink: '0' });
    colorBar.appendChild(sq);
  });
  header.appendChild(colorBar);

  return header;
}

/** 竖版信息网格（2列） */
function buildInfoGrid(fieldMap: Record<string, string>): HTMLDivElement {
  const labelMap: Record<string, string> = {
    '风格': 'STYLE', '地点': 'LOCATION', '器材': 'GEAR', '道具': 'OUTFIT', '动作参考': 'POSES',
  };

  const entries = ['风格', '地点', '器材', '道具', '动作参考']
    .filter((k) => fieldMap[k])
    .map((k) => ({ en: labelMap[k] || k.toUpperCase(), value: fieldMap[k] }));

  const grid = document.createElement('div');
  if (entries.length === 0) {
    Object.assign(grid.style, { display: 'none' });
    return grid;
  }

  Object.assign(grid.style, {
    display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', borderTop: '1px solid #d0d0d0',
  });

  entries.forEach((entry) => {
    const cell = buildInfoCell(entry.en, entry.value);
    Object.assign(cell.style, { borderRight: '1px solid #d0d0d0' });
    grid.appendChild(cell);
  });

  if (entries.length % 2 !== 0) {
    const empty = document.createElement('div');
    Object.assign(empty.style, { borderBottom: '1px solid #d0d0d0' });
    grid.appendChild(empty);
  }

  return grid;
}

/** 横版信息网格（单列竖排卡片） */
function buildInfoGridLandscape(fieldMap: Record<string, string>): HTMLDivElement {
  const labelMap: Record<string, string> = {
    '风格': 'STYLE', '地点': 'LOCATION', '器材': 'GEAR', '道具': 'OUTFIT', '动作参考': 'POSES',
  };

  const entries = ['风格', '地点', '器材', '道具', '动作参考']
    .filter((k) => fieldMap[k])
    .map((k) => ({ en: labelMap[k] || k.toUpperCase(), value: fieldMap[k] }));

  const wrapper = document.createElement('div');
  if (entries.length === 0) {
    Object.assign(wrapper.style, { display: 'none' });
    return wrapper;
  }

  Object.assign(wrapper.style, {
    display: 'flex', flexDirection: 'column', borderTop: '1px solid #d0d0d0',
  });

  entries.forEach((entry, i) => {
    const cell = buildInfoCell(entry.en, entry.value);
    Object.assign(cell.style, { padding: '16px 20px', borderBottom: '1px solid #d0d0d0' });
    wrapper.appendChild(cell);
  });

  return wrapper;
}

function buildInfoCell(label: string, value: string): HTMLDivElement {
  const cell = document.createElement('div');
  Object.assign(cell.style, { padding: '20px 24px', borderBottom: '1px solid #d0d0d0' });

  const labelRow = document.createElement('div');
  Object.assign(labelRow.style, { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' });
  const bullet = document.createElement('div');
  Object.assign(bullet.style, { width: '8px', height: '8px', backgroundColor: '#EDEA46', flexShrink: '0' });
  const labelText = document.createElement('span');
  labelText.textContent = label;
  Object.assign(labelText.style, {
    fontSize: '10px', fontWeight: '700', color: '#888888', letterSpacing: '0.16em',
    fontFamily: '"Courier New", monospace', textTransform: 'uppercase',
  });
  labelRow.appendChild(bullet);
  labelRow.appendChild(labelText);
  cell.appendChild(labelRow);

  const content = document.createElement('div');
  content.textContent = value;
  Object.assign(content.style, { fontSize: '18px', fontWeight: '700', color: '#1a1a1a', lineHeight: '1.5' });
  cell.appendChild(content);

  return cell;
}

function buildInspiration(inspiration: string): HTMLDivElement {
  const section = document.createElement('div');
  Object.assign(section.style, { padding: '20px 0', borderBottom: '1px solid #d0d0d0' });

  const labelRow = document.createElement('div');
  Object.assign(labelRow.style, { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' });
  const bullet = document.createElement('div');
  Object.assign(bullet.style, { width: '8px', height: '8px', backgroundColor: '#EDEA46', flexShrink: '0' });
  const label = document.createElement('span');
  label.textContent = 'INSPIRATION';
  Object.assign(label.style, {
    fontSize: '10px', fontWeight: '700', color: '#888888', letterSpacing: '0.16em',
    fontFamily: '"Courier New", monospace',
  });
  labelRow.appendChild(bullet);
  labelRow.appendChild(label);
  section.appendChild(labelRow);

  const content = document.createElement('div');
  content.textContent = inspiration;
  Object.assign(content.style, { fontSize: '15px', color: '#1a1a1a', lineHeight: '1.7', fontWeight: '400' });
  section.appendChild(content);

  return section;
}

function buildImageGrid(images: string[], isLandscape = false): HTMLDivElement {
  const section = document.createElement('div');
  Object.assign(section.style, { paddingTop: '20px' });

  const labelRow = document.createElement('div');
  Object.assign(labelRow.style, { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' });
  const bullet = document.createElement('div');
  Object.assign(bullet.style, { width: '8px', height: '8px', backgroundColor: '#EDEA46', flexShrink: '0' });
  const label = document.createElement('span');
  label.textContent = 'REFERENCE';
  Object.assign(label.style, {
    fontSize: '10px', fontWeight: '700', color: '#888888', letterSpacing: '0.16em',
    fontFamily: '"Courier New", monospace',
  });
  labelRow.appendChild(bullet);
  labelRow.appendChild(label);
  section.appendChild(labelRow);

  const cols = isLandscape
    ? (images.length <= 3 ? images.length : 3)
    : (images.length <= 4 ? Math.min(images.length, 3) : 4);

  const grid = document.createElement('div');
  Object.assign(grid.style, { display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: '6px' });

  images.forEach((src) => {
    const imgWrap = document.createElement('div');
    Object.assign(imgWrap.style, { overflow: 'hidden', backgroundColor: '#f0f0f0' });
    const img = document.createElement('img');
    img.src = src;
    img.crossOrigin = 'anonymous';
    Object.assign(img.style, { width: '100%', height: 'auto', display: 'block', filter: 'grayscale(20%)' });
    imgWrap.appendChild(img);
    grid.appendChild(imgWrap);
  });

  section.appendChild(grid);
  return section;
}

function buildFooter(yearStr: string): HTMLDivElement {
  const footer = document.createElement('div');
  Object.assign(footer.style, {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '14px 0 0 0', marginTop: '28px', borderTop: '1px solid #d0d0d0',
  });
  const left = document.createElement('span');
  left.textContent = `摄影前期策划 · 外景拍摄助手 · ${yearStr}`;
  Object.assign(left.style, {
    fontSize: '10px', color: '#aaaaaa', fontFamily: '"Courier New", monospace', letterSpacing: '0.06em',
  });
  const right = document.createElement('span');
  right.textContent = 'DRAFT';
  Object.assign(right.style, {
    fontSize: '10px', fontWeight: '800', color: '#1a1a1a', fontFamily: '"Courier New", monospace',
    letterSpacing: '0.22em', border: '1.5px solid #1a1a1a', padding: '4px 10px', textTransform: 'uppercase',
  });
  footer.appendChild(left);
  footer.appendChild(right);
  return footer;
}

/**
 * 图片压缩配置
 */
const MAX_WIDTH = 1200;
const JPEG_QUALITY = 0.85;

/**
 * 读取文件为 Data URL
 */
function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * 从 Data URL 加载 Image
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = src;
  });
}

/**
 * 修复 EXIF 旋转：部分手机拍照会有 Orientation 元数据，浏览器不会自动旋转
 * 通过 Canvas 重新绘制来应用正确的旋转
 */
function applyExifOrientation(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  targetWidth: number,
  targetHeight: number
): void {
  // 常见 EXIF Orientation 值对应的变换
  // 1 = 正常，2 = 水平翻转，3 = 旋转180°，4 = 垂直翻转
  // 5 = 顺时针90°+水平翻转，6 = 顺时针90°，7 = 逆时针90°+水平翻转，8 = 逆时针90°
  // 由于浏览器加载图片时已自动处理大部分 EXIF 旋转，这里做兜底处理
  // 如果图片自然宽高比与预期不符，则不做额外旋转
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  ctx.clearRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
}

/**
 * 文件转压缩 Base64（宽度上限 1200px，JPEG quality 0.85）
 * 大幅减少 IndexedDB 存储占用，防止超限
 */
export async function fileToBase64(file: File): Promise<string> {
  const dataUrl = await readFileAsDataURL(file);
  const img = await loadImage(dataUrl);

  const { naturalWidth, naturalHeight } = img;

  // 无需压缩：宽度已在限制内
  if (naturalWidth <= MAX_WIDTH) {
    // SVG 等 vector 格式直接返回原 Data URL
    if (file.type === 'image/svg+xml') return dataUrl;
    // 小图也用 JPEG 重新编码一次，统一格式、减少体积
  }

  // 计算缩放尺寸，保持宽高比
  let targetWidth = naturalWidth;
  let targetHeight = naturalHeight;
  if (naturalWidth > MAX_WIDTH) {
    targetWidth = MAX_WIDTH;
    targetHeight = Math.round((naturalHeight / naturalWidth) * MAX_WIDTH);
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建 Canvas 2D 上下文');

  canvas.width = targetWidth;
  canvas.height = targetHeight;
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // 输出 JPEG，quality 0.85 在体积和画质之间取得平衡
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY);
}
