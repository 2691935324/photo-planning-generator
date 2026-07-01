/**
 * 统一日期格式化 — 兜底处理 ISO / datetime-local / date 等各种输入
 * 输出固定格式：YYYY/MM/DD
 */
export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '';

  try {
    // 处理各种 ISO 变体：2026-06-12T13:36、2026-06-12T13:36:00.000Z、2026-06-12
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr; // 解析失败返回原值

    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}/${m}/${day}`;
  } catch {
    return dateStr;
  }
}

/**
 * 格式化日期用于文件名（纯数字，无分隔符）
 */
export function formatDateCompact(dateStr: string | undefined | null): string {
  if (!dateStr) return 'unknown';

  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'unknown';

    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  } catch {
    return 'unknown';
  }
}
