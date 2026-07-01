'use client';

import { PhotoPlan, PhotoPlanCard } from '@/types';
import { ensureLogin, getDB } from './cloudbase';
import { photoPlanDB } from './db';

const COLLECTION = 'plans';

/**
 * CloudBaseStore — 以 CloudBase 为主存储、IndexedDB 为离线缓存的统一数据层。
 *
 * 写入：直接写 CloudBase，成功后同步到 IndexedDB 缓存
 * 读取：优先 IndexedDB（快），如缓存为空则读 CloudBase 并回填
 *
 * 接口与 PhotoPlanDB 完全一致，替换只需改 import。
 */
class CloudBaseStore {
  private ready = false;

  async init(): Promise<void> {
    if (this.ready) return;

    // 1. 匿名登录 CloudBase
    await ensureLogin();

    // 2. 初始化 IndexedDB（作为本地缓存）
    await photoPlanDB.init();

    // 3. 如果 IndexedDB 已有数据但 CloudBase 为空 → 迁移到云端
    const localPlans = await photoPlanDB.getAllPlans();
    if (localPlans.length > 0) {
      try {
        const db = getDB();
        const { total } = await db.collection(COLLECTION).count();
        if (total === 0) {
          // 本地有数据，云端为空 → 全量迁移
          console.log(`[CloudBase] 迁移 ${localPlans.length} 条本地数据到云端...`);
          for (const plan of localPlans) {
            await db.collection(COLLECTION).add(plan);
          }
          console.log('[CloudBase] 迁移完成');
        }
      } catch (e) {
        console.warn('[CloudBase] 迁移检查失败，继续使用本地缓存:', e);
      }
    }

    this.ready = true;
  }

  async addPlan(plan: PhotoPlan): Promise<void> {
    await this.init();
    const db = getDB();

    try {
      await db.collection(COLLECTION).add(plan);
    } catch (e) {
      console.error('[CloudBase] addPlan 失败:', e);
    }

    // 同步到 IndexedDB 缓存
    try {
      const exists = await photoPlanDB.getPlan(plan.id);
      if (exists) {
        await photoPlanDB.updatePlan(plan);
      } else {
        await photoPlanDB.addPlan(plan);
      }
    } catch {}
  }

  async updatePlan(plan: PhotoPlan): Promise<void> {
    await this.init();
    const db = getDB();

    try {
      const $ = (db as any).command;
      await db
        .collection(COLLECTION)
        .where({ id: $.eq(plan.id) })
        .update(plan);
    } catch (e) {
      console.error('[CloudBase] updatePlan 失败:', e);
    }

    // 同步缓存
    try {
      await photoPlanDB.updatePlan(plan);
    } catch {}
  }

  async deletePlan(id: string): Promise<void> {
    await this.init();
    const db = getDB();

    try {
      const $ = (db as any).command;
      await db
        .collection(COLLECTION)
        .where({ id: $.eq(id) })
        .remove();
    } catch (e) {
      console.error('[CloudBase] deletePlan 失败:', e);
    }

    // 同步缓存
    try {
      await photoPlanDB.deletePlan(id);
    } catch {}
  }

  async getPlan(id: string): Promise<PhotoPlan | null> {
    await this.init();

    // 优先从本地拿（快）
    const cached = await photoPlanDB.getPlan(id);
    if (cached) return cached;

    // 缓存没有，从云端拿
    try {
      const db = getDB();
      const $ = (db as any).command;
      const res = await db
        .collection(COLLECTION)
        .where({ id: $.eq(id) })
        .limit(1)
        .get();
      if (res.data && res.data.length > 0) {
        const plan = res.data[0] as PhotoPlan;
        // 回填缓存
        await photoPlanDB.addPlan(plan as PhotoPlan).catch(() => {});
        return plan;
      }
    } catch (e) {
      console.error('[CloudBase] getPlan 失败:', e);
    }

    return null;
  }

  async getAllPlans(): Promise<PhotoPlan[]> {
    await this.init();

    try {
      const db = getDB();
      const res = await db.collection(COLLECTION).get();
      if (res.data && res.data.length > 0) {
        const plans = res.data as PhotoPlan[];

        // 回填 IndexedDB 缓存（静默）
        try {
          for (const plan of plans) {
            await photoPlanDB.addPlan(plan as PhotoPlan).catch(() => {});
          }
        } catch {}

        return plans;
      }
    } catch (e) {
      console.error('[CloudBase] getAllPlans 失败，使用本地缓存:', e);
    }

    // CloudBase 失败或无数据，回退到本地
    return photoPlanDB.getAllPlans();
  }

  async getAllPlanCards(): Promise<PhotoPlanCard[]> {
    const plans = await this.getAllPlans();
    return plans
      .map((plan) => ({
        id: plan.id,
        title: plan.title,
        style: plan.style,
        location: plan.location,
        shootDate: plan.shootDate,
        thumbnailImage: plan.exampleImages[plan.coverImageIndex ?? 0] || undefined,
        sortOrder: plan.sortOrder,
        createdAt: plan.createdAt,
      }))
      .sort((a, b) => {
        if (a.sortOrder !== b.sortOrder) return b.sortOrder - a.sortOrder;
        return new Date(b.shootDate).getTime() - new Date(a.shootDate).getTime();
      });
  }

  async updateSortOrders(orders: { id: string; sortOrder: number }[]): Promise<void> {
    await this.init();
    const db = getDB();

    try {
      const $ = (db as any).command;
      await Promise.all(
        orders.map(({ id, sortOrder }) =>
          db
            .collection(COLLECTION)
            .where({ id: $.eq(id) })
            .update({ sortOrder })
        )
      );
    } catch (e) {
      console.error('[CloudBase] updateSortOrders 失败:', e);
    }

    // 同步缓存
    try {
      await photoPlanDB.updateSortOrders(orders);
    } catch {}
  }

  /**
   * 监听数据变更（供首页实时刷新用）
   * 返回取消监听的函数
   */
  onDataChange(callback: (plans: PhotoPlan[]) => void): () => void {
    const db = getDB();
    const watcher = db
      .collection(COLLECTION)
      .watch({
        onChange: () => {
          this.getAllPlans().then((plans) => callback(plans));
        },
        onError: (err: Error) => {
          console.error('[CloudBase] watch error:', err);
        },
      });

    return () => {
      watcher.close();
    };
  }
}

export const cloudbaseStore = new CloudBaseStore();
