/**
 * 创建页草稿存储 — localStorage 实现
 * - 表单变化后 2 秒自动保存
 * - 页面加载时检测是否有草稿
 * - 提交成功后自动清除
 * - base64 图片过大时降级（只保存文本，图片提示需重新上传）
 */

const DRAFT_KEY = 'photo-plan-draft';
const MAX_DRAFT_SIZE = 3 * 1024 * 1024; // 3MB 上限（localStorage 通常限制 5-10MB）

export interface DraftData {
  title: string;
  style: string;
  location: string;
  inspiration: string;
  equipment: string;
  shootDate: string;
  props: string;
  poses: string;
  itinerary: { time: string; location: string; activity: string; notes: string }[];
  exampleImages: string[];
  imagesDropped: boolean;
  savedAt: string;
}

export function saveDraft(
  formData: Omit<DraftData, 'exampleImages' | 'imagesDropped' | 'savedAt' | 'itinerary'>,
  exampleImages: string[],
  itinerary: { time: string; location: string; activity: string; notes: string }[] = []
): void {
  const textOnly = JSON.stringify({
    ...formData,
    itinerary,
    exampleImages: [],
    imagesDropped: false,
    savedAt: new Date().toISOString(),
  });

  const textSize = new Blob([textOnly]).size;

  // 尝试包含图片
  const withImages: DraftData = {
    ...formData,
    itinerary,
    exampleImages,
    imagesDropped: false,
    savedAt: new Date().toISOString(),
  };

  const fullJson = JSON.stringify(withImages);
  const fullSize = new Blob([fullJson]).size;

  if (fullSize <= MAX_DRAFT_SIZE) {
    // 图片能塞下，全量保存
    localStorage.setItem(DRAFT_KEY, fullJson);
  } else if (textSize <= MAX_DRAFT_SIZE) {
    // 图片太大，降级：只存文本
    const degraded: DraftData = {
      ...formData,
      itinerary,
      exampleImages: [],
      imagesDropped: true,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(degraded));
  }
  // 如果纯文本也超 3MB…理论上不可能，就算了
}

export function loadDraft(): DraftData | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;

    const data = JSON.parse(raw) as DraftData;

    // 验证必要字段存在
    const required = ['title', 'style', 'location'];
    for (const field of required) {
      if (!(field in data)) return null;
    }

    // 兼容旧草稿：无 itinerary 字段时给空数组
    if (!data.itinerary) data.itinerary = [];

    return data;
  } catch {
    // JSON 解析失败，清除坏数据
    localStorage.removeItem(DRAFT_KEY);
    return null;
  }
}

export function clearDraft(): void {
  localStorage.removeItem(DRAFT_KEY);
}
