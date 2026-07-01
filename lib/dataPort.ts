import { PhotoPlan } from '@/types';
import { cloudbaseStore } from '@/lib/cloudbaseStore';

/**
 * 导出所有计划为 JSON 文件并触发浏览器下载
 * 文件名格式：photography-plans-2026-06-02.json
 */
export async function exportAllPlans(): Promise<void> {
  await cloudbaseStore.init();
  const plans = await cloudbaseStore.getAllPlans();

  if (plans.length === 0) {
    alert('没有可导出的计划，请先创建拍摄计划。');
    return;
  }

  const exportData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    plans,
  };

  const json = JSON.stringify(exportData, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `photography-plans-${dateStr}.json`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * 校验导入的 JSON 数据结构是否正确
 */
function validateImportData(data: unknown): { valid: true; plans: PhotoPlan[] } | { valid: false; error: string } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: '文件格式错误：不是有效的 JSON 对象。' };
  }

  const obj = data as Record<string, unknown>;

  if (!Array.isArray(obj.plans)) {
    return { valid: false, error: '文件格式错误：缺少 plans 数组。' };
  }

  const requiredFields: (keyof PhotoPlan)[] = [
    'id', 'title', 'style', 'location', 'inspiration',
    'equipment', 'shootDate', 'props', 'poses', 'exampleImages',
  ];

  for (let i = 0; i < obj.plans.length; i++) {
    const plan = obj.plans[i] as Record<string, unknown>;
    for (const field of requiredFields) {
      if (!(field in plan)) {
        return {
          valid: false,
          error: `第 ${i + 1} 个计划缺少必要字段「${field}」。`,
        };
      }
    }
    if (!Array.isArray(plan.exampleImages)) {
      return {
        valid: false,
        error: `第 ${i + 1} 个计划的 exampleImages 不是数组。`,
      };
    }
  }

  return { valid: true, plans: obj.plans as PhotoPlan[] };
}

/**
 * 从 JSON 文件导入计划到 IndexedDB
 * - 按 id 去重：已存在的计划会跳过
 * - 返回导入统计（新增 / 跳过数量）
 */
export async function importPlansFromJSON(file: File): Promise<{ imported: number; skipped: number }> {
  const text = await file.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('文件解析失败：不是有效的 JSON 格式。');
  }

  const validation = validateImportData(data);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  await cloudbaseStore.init();
  const existingPlans = await cloudbaseStore.getAllPlans();
  const existingIds = new Set(existingPlans.map((p) => p.id));

  let imported = 0;
  let skipped = 0;

  for (const plan of validation.plans) {
    if (existingIds.has(plan.id)) {
      skipped++;
      continue;
    }
    // 确保 coverImageIndex 合法
    if (
      plan.coverImageIndex !== undefined &&
      (plan.coverImageIndex < 0 || plan.coverImageIndex >= plan.exampleImages.length)
    ) {
      plan.coverImageIndex = 0;
    }
    await cloudbaseStore.addPlan(plan);
    existingIds.add(plan.id);
    imported++;
  }

  return { imported, skipped };
}
