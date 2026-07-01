'use client';

import cloudbase from '@cloudbase/js-sdk';

let app: ReturnType<typeof cloudbase.init> | null = null;
let db: ReturnType<ReturnType<typeof cloudbase.init>['database']> | null = null;
let initPromise: Promise<void> | null = null;

export function getCloudBase() {
  if (!app) {
    const envId = process.env.NEXT_PUBLIC_CLOUDBASE_ENV_ID;
    if (!envId) throw new Error('NEXT_PUBLIC_CLOUDBASE_ENV_ID not set');

    app = cloudbase.init({ env: envId });
  }
  return app;
}

export function getDB() {
  if (!db) {
    db = getCloudBase().database();
    (db as any).command = (getCloudBase().database() as any).Command;
  }
  return db;
}

/**
 * 匿名登录 CloudBase（首次调用自动登录，后续复用本地 session）
 */
export async function ensureLogin(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const app = getCloudBase();
    const auth = app.auth({ persistence: 'local' });

    // 检查是否已登录
    const loginState = await auth.getLoginState();
    if (loginState) return; // 已登录，无需重复

    // 匿名登录
    await auth.anonymousAuthProvider().signIn();
    console.log('[CloudBase] 匿名登录成功');
  })();

  return initPromise;
}
