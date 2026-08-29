import { NextResponse } from 'next/server';
import { db } from '@smartinfo/db';
import { requireUser, isNextResponse } from '@/lib/auth';
import { GoogleGenAI, Type } from '@google/genai';

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ ok: false, error: { code: 'AI_NOT_CONFIGURED', message: 'AI xizmati hozircha sozlanmagan' } }, { status: 503 });
    }
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    // Rate Limiting: 10 per month
    const currentMonthStart = new Date();
    currentMonthStart.setDate(1);
    currentMonthStart.setHours(0, 0, 0, 0);

    const callCount = await db.aiLog.count({
      where: {
        userId: user.id,
        createdAt: { gte: currentMonthStart }
      }
    });

    if (callCount >= 10) {
      return NextResponse.json({ ok: false, error: { code: 'LIMIT_EXCEEDED', message: 'Siz joriy oy uchun ajratilgan bepul AI so\'rovlari limitidan (10 ta) o\'tib ketdingiz' } }, { status: 403 });
    }

    const { prompt } = await request.json();

    if (!prompt) {
      return NextResponse.json({ ok: false, error: { code: 'MISSING_PROMPT', message: 'Prompt kiritilmadi' } }, { status: 400 });
    }

    const startTime = Date.now();

    // Call Gemini 2.5 Flash
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Generate a report or presentation content based on this prompt: ${prompt}`,
      config: {
        systemInstruction: "You are SmartInfo AI. You must return exactly the JSON required to fill the user's template content based on the prompt. Keep it professional, in Uzbek.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            text: { type: Type.STRING },
            metric1: { type: Type.STRING },
            metricLabel1: { type: Type.STRING },
            metric2: { type: Type.STRING },
            metricLabel2: { type: Type.STRING },
          },
          required: ["title", "text", "metric1", "metricLabel1", "metric2", "metricLabel2"]
        }
      }
    });

    const durationMs = Date.now() - startTime;
    const tokensUsed = response.usageMetadata?.totalTokenCount || 0;
    
    let responseData = {};
    if (response.text) {
      responseData = JSON.parse(response.text);
    }

    await db.aiLog.create({
      data: {
        userId: user.id,
        action: 'AI_GENERATE',
        prompt,
        tokensUsed,
        durationMs
      }
    });

    return NextResponse.json({ ok: true, data: responseData });
  } catch (err) {
    console.error("AI Error:", err);
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'AI xizmatida xatolik yuz berdi' } }, { status: 500 });
  }
}
