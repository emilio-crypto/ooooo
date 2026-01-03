import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEFAULT_MODEL = 'nova-2';

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.DEEPGRAM_API_KEY || process.env.NEXT_PUBLIC_DEEPGRAM_API_KEY;
    if (!apiKey) {
      return new NextResponse('DEEPGRAM_API_KEY is not configured', { status: 500 });
    }

    const audioBuffer = await request.arrayBuffer();
    if (audioBuffer.byteLength === 0) {
      return new NextResponse('Empty audio payload', { status: 400 });
    }

    const contentType = request.headers.get('content-type') ?? 'application/octet-stream';
    const url = new URL('https://api.deepgram.com/v1/listen');
    
    // Parse language from query
    const { searchParams } = new URL(request.url);
    const language = searchParams.get('language');

    url.searchParams.set('model', DEFAULT_MODEL);
    url.searchParams.set('punctuate', 'true');
    url.searchParams.set('smart_format', 'true');

    if (language && language !== 'auto') {
      url.searchParams.set('language', language);
    } else {
      url.searchParams.set('detect_language', 'true');
    }

    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: {
        Authorization: `Token ${apiKey}`,
        'Content-Type': contentType,
      },
      body: Buffer.from(audioBuffer),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return new NextResponse(errorText || 'Deepgram error', { status: response.status });
    }

    const data = await response.json();
    const transcript =
      data?.results?.channels?.[0]?.alternatives?.[0]?.transcript ?? '';

    return NextResponse.json(
      { transcript },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      },
    );
  } catch (error) {
    console.error('Transcription error:', error);
    return new NextResponse('Transcription error', { status: 500 });
  }
}
