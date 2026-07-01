import { NextRequest, NextResponse } from 'next/server';

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, location, shootDate } = body;

    if (!title) {
      return NextResponse.json({ error: '缺少拍摄主题' }, { status: 400 });
    }

    const prompt = `你是一个专业的摄影策划助手。根据以下信息，帮我完善拍摄计划的其他字段。

拍摄主题：${title}
拍摄地点：${location || '未指定'}
拍摄日期：${shootDate || '未指定'}

请严格按照以下 JSON 格式返回，不要有任何其他内容或解释：
{
  "style": "推荐拍摄风格（10字以内）",
  "inspiration": "拍摄灵感描述（2-3句话，中文）",
  "equipment": "推荐器材，每行一个，用换行分隔",
  "props": "推荐道具，每行一个，用换行分隔",
  "poses": "推荐动作参考，每行一个，用换行分隔"
}`;

    // 临时绕过系统代理
    const originalProxy = process.env.http_proxy;
    const originalHttpsProxy = process.env.https_proxy;
    process.env.http_proxy = '';
    process.env.https_proxy = '';

    let res;
    try {
      res = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
          temperature: 0.7,
        }),
      });
    } finally {
      process.env.http_proxy = originalProxy;
      process.env.https_proxy = originalHttpsProxy;
    }

    if (!res.ok) {
      const errText = await res.text();
      console.error('DeepSeek API error:', errText);
      return NextResponse.json({ error: 'AI 服务调用失败：' + errText }, { status: 500 });
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json({ error: 'AI 返回内容为空' }, { status: 500 });
    }

    const result = JSON.parse(content);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('AI fill route error:', error);
    return NextResponse.json({ error: error.message || '服务器错误' }, { status: 500 });
  }
}
