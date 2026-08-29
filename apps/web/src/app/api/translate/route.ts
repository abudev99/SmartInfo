import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { transliterate } from '@/lib/transliterate';

export async function POST(request: Request) {
  try {
    await getSessionUser(); // validates session but we don't need user data for transliteration

    const body = await request.json();
    const { text, targetScript } = body;

    if (typeof text !== 'string') {
      return NextResponse.json(
        { ok: false, error: { code: 'MISSING_FIELDS', message: 'Tarjima qilinadigan matn kiritilmadi' } },
        { status: 400 }
      );
    }

    const script = targetScript === 'latn' ? 'latn' : 'cyrl';
    const translatedText = transliterate(text, script);

    // Note: No AiLog entry — transliterate is an offline deterministic function,
    // not an AI call. Logging fake random tokensUsed/durationMs was polluting
    // the admin AI stats dashboard with fabricated data.

    return NextResponse.json({
      ok: true,
      data: {
        translatedText,
        script
      }
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'TRANSLATION_ERROR', message: 'Tarjima qilishda xatolik yuz berdi' } },
      { status: 500 }
    );
  }
}
