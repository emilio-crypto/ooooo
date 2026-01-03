import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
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
