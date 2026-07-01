export interface ItineraryItem {
  id: string;
  time: string;       // HH:MM 格式
  location: string;   // 该时段拍摄地点
  activity: string;   // 拍摄内容/活动
  notes?: string;     // 备注（可选）
}

export interface RouteInfo {
  distance: string;   // 如 "3.2公里"
  duration: string;   // 如 "15分钟"
  mode: string;       // driving | walking | transit
  steps: string[];    // 路线步骤
}

export interface PhotoPlan {
  id: string;
  title: string; // 拍摄主题
  style: string; // 风格
  location: string; // 地点
  inspiration: string; // 灵感
  equipment: string; // 器材
  shootDate: string; // 拍摄时间
  props: string; // 道具
  poses: string; // 动作参考
  exampleImages: string[]; // 上传的例图（base64）
  coverImageIndex?: number; // 主页卡片封面图索引（默认为0=第一张）
  itinerary?: ItineraryItem[]; // 行程安排
  sortOrder: number; // 拖拽排序序号（越大越靠前）
  createdAt: string;
}

export interface PhotoPlanCard {
  id: string;
  title: string;
  style: string;
  location: string;
  shootDate: string;
  thumbnailImage?: string;
  sortOrder: number;
  createdAt: string;
}
