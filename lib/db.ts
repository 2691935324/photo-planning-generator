import { PhotoPlan, PhotoPlanCard } from '@/types';

const DB_NAME = 'PhotographyPlannerDB';
const DB_VERSION = 2;
const STORE_NAME = 'plans';

class PhotoPlanDB {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('shootDate', 'shootDate', { unique: false });
          store.createIndex('sortOrder', 'sortOrder', { unique: false });
        } else {
          // v1 → v2：补充 sortOrder 索引
          const tx = (event.target as IDBOpenDBRequest).transaction;
          const store = tx?.objectStore(STORE_NAME);
          if (store && !store.indexNames.contains('sortOrder')) {
            store.createIndex('sortOrder', 'sortOrder', { unique: false });
          }
        }
      };
    });
  }

  async addPlan(plan: PhotoPlan): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.add(plan);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async updatePlan(plan: PhotoPlan): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(plan);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async deletePlan(id: string): Promise<void> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getPlan(id: string): Promise<PhotoPlan | null> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async getAllPlans(): Promise<PhotoPlan[]> {
    if (!this.db) await this.init();

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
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
        // 优先按 sortOrder 降序，其次按拍摄时间降序
        if (a.sortOrder !== b.sortOrder) return b.sortOrder - a.sortOrder;
        return new Date(b.shootDate).getTime() - new Date(a.shootDate).getTime();
      });
  }

  /**
   * 批量更新排序序号（拖拽排序后调用）
   */
  async updateSortOrders(orders: { id: string; sortOrder: number }[]): Promise<void> {
    if (!this.db) await this.init();

    const transaction = this.db!.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);

    await Promise.all(
      orders.map(({ id, sortOrder }) => {
        return new Promise<void>((resolve, reject) => {
          const getReq = store.get(id);
          getReq.onsuccess = () => {
            const plan = getReq.result as PhotoPlan;
            if (plan) {
              plan.sortOrder = sortOrder;
              const putReq = store.put(plan);
              putReq.onsuccess = () => resolve();
              putReq.onerror = () => reject(putReq.error);
            } else {
              resolve(); // 计划不存在，跳过
            }
          };
          getReq.onerror = () => reject(getReq.error);
        });
      })
    );
  }
}

export const photoPlanDB = new PhotoPlanDB();
