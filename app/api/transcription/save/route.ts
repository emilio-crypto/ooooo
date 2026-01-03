import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return null;
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return new NextResponse('Supabase env is not configured', { status: 503 });
    }

    const body = await request.json();
    const { meetingId, segments } = body;

    if (!meetingId || !segments || !Array.isArray(segments)) {
      return new NextResponse('Invalid payload', { status: 400 });
    }

    if (segments.length === 0) {
      return NextResponse.json({ saved: 0 });
    }

    // Map segments to table schema
    // Table: transcript_segments (meeting_id, source_lang, source_text)
    const rows = segments.map((seg: any) => ({
      meeting_id: meetingId,
      source_text: seg.text,
      source_lang: seg.language || 'auto',
      // speaker_id? Can use seg.source
      speaker_id: seg.source || 'unknown',
    }));

    const { error } = await supabase
      .from('transcript_segments')
      .insert(rows);

    if (error) {
      console.error('Supabase insert error:', error);
      return new NextResponse('Database error: ' + error.message, { status: 500 });
    }

    return NextResponse.json({ saved: rows.length });
  } catch (error) {
    console.error('Save transcription error:', error);
    return new NextResponse('Internal error', { status: 500 });
  }
}
