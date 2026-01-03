import { NextRequest, NextResponse } from 'next/server';
import { APP_KNOWLEDGE } from '@/lib/app-knowledge';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type AgentMessage = {
  role: 'user' | 'assistant';
  content: string;
};

const MAX_MESSAGES = 12;

function normalizeBaseUrl(baseUrl: string) {
  return baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.OLLAMA_API_KEY;
    const rawBaseUrl = process.env.OLLAMA_BASE_URL ?? 'https://ollama.com/v1';
    const baseUrl = rawBaseUrl.includes('api.ollama.com')
      ? 'https://ollama.com/v1'
      : rawBaseUrl;
    const model = process.env.OLLAMA_MODEL ?? 'gpt-oss-120b-cloud';

    if (!apiKey) {
      return new NextResponse('OLLAMA_API_KEY is not configured', { status: 500 });
    }

    const body = await request.json();
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const messages: AgentMessage[] = rawMessages
      .filter(
        (message: AgentMessage) =>
          message &&
          (message.role === 'user' || message.role === 'assistant') &&
          typeof message.content === 'string',
      )
      .slice(-MAX_MESSAGES);

    if (messages.length === 0) {
      return new NextResponse('No messages provided', { status: 400 });
    }

    const systemPrompt = [
      'You are the Success Class AI Agent.',
      'You know the app structure, features, and UX.',
      'Use the app knowledge below to answer questions.',
      'If you are unsure, say so and ask a follow-up question.',
      'Never output secrets, keys, or private data.',
      '',
      'App knowledge:',
      APP_KNOWLEDGE,
    ].join('\n');

    const url = new URL('chat/completions', normalizeBaseUrl(baseUrl));
    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        temperature: 0.2,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return new NextResponse(errorText, { status: response.status });
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content;

    if (!reply || typeof reply !== 'string') {
      return new NextResponse('No response from model', { status: 502 });
    }

    return NextResponse.json(
      { reply: reply.trim() },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      },
    );
  } catch (error) {
    console.error('Agent error:', error);
    return new NextResponse('Agent error', { status: 500 });
  }
}
