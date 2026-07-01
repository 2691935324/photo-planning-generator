import { NextRequest, NextResponse } from 'next/server';

// 火山方舟 Seedream API — OpenAI 兼容格式
// 文档: https://www.volcengine.com/docs/82379/1824121
const SEEDREAM_URL = 'https://ark.cn-beijing.volces.com/api/v3/images/generations';
const API_KEY = process.env.VOLCENGINE_API_KEY;
const MODEL = 'doubao-seedream-5-0-260128';

interface SeedreamResponse {
  data?: Array<{
    url?: string;
    b64_json?: string;
    revised_prompt?: string;
  }>;
  error?: { message: string };
}

async function generateOneImage(prompt: string): Promise<string> {
  const res = await fetch(SEEDREAM_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      prompt,
      size: '2K',
      output_format: 'png',
      response_format: 'b64_json',
      watermark: false,
    }),
    signal: AbortSignal.timeout(60000),
  });

  const data: SeedreamResponse = await res.json();

  if (!res.ok) {
    const errMsg = data.error?.message || `HTTP ${res.status}`;
    throw new Error(`Seedream 生成失败: ${errMsg}`);
  }

  const b64 = data.data?.[0]?.b64_json;
  if (!b64) {
    throw new Error('Seedream 未返回图片数据');
  }

  return `data:image/png;base64,${b64}`;
}

export async function POST(request: NextRequest) {
  try {
    if (!API_KEY) {
      return NextResponse.json(
        {
          error:
            '未配置 VOLCENGINE_API_KEY。\n\n请在 .env.local 添加:\nVOLCENGINE_API_KEY=你的火山方舟API Key\n\n获取方式:\n1. 打开 https://console.volcengine.com/ark/region:ark+cn-beijing/apikey\n2. 创建 API Key 并复制\n3. 粘贴到 .env.local',
        },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { prompt, count = 4 } = body;

    if (!prompt || !prompt.trim()) {
      return NextResponse.json({ error: '请输入图片描述文本' }, { status: 400 });
    }

    const imageCount = Math.min(Math.max(1, count), 4);
    // 每次加不同后缀让图片有变化
    const suffixes = [
      '',
      ', different angle',
      ', close-up shot',
      ', wide shot',
    ];

    const images: string[] = [];
    for (let i = 0; i < imageCount; i++) {
      const fullPrompt = prompt.trim() + (imageCount > 1 ? suffixes[i] || '' : '');
      console.log(`[generate-image] Seedream ${i + 1}/${imageCount}`);
      const base64 = await generateOneImage(fullPrompt);
      images.push(base64);
    }

    return NextResponse.json({ images });
  } catch (error: any) {
    console.error('[generate-image] Error:', error);
    return NextResponse.json(
      { error: error.message || '图片生成失败，请重试' },
      { status: 500 }
    );
  }
}
