import { RoomServiceClient, TrackSource } from 'livekit-server-sdk';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const API_KEY = process.env.LIVEKIT_API_KEY;
const API_SECRET = process.env.LIVEKIT_API_SECRET;
const LIVEKIT_URL = process.env.LIVEKIT_URL;

export async function POST(request: NextRequest) {
  try {
    if (!API_KEY || !API_SECRET || !LIVEKIT_URL) {
      throw new Error('LIVEKIT_API_KEY, LIVEKIT_API_SECRET, or LIVEKIT_URL is not defined');
    }

    const body = await request.json();
    const { roomName, participantIdentity, trackSource, muted } = body;

    if (!roomName || !participantIdentity || trackSource === undefined || muted === undefined) {
      return new NextResponse('Missing required fields', { status: 400 });
    }

    const svc = new RoomServiceClient(LIVEKIT_URL, API_KEY, API_SECRET);
    
    // Convert string source to TrackSource enum if needed, or rely on SDK handling
    // source: 0 = unknown, 1 = camera, 2 = microphone, 3 = screenshare
    // references: https://docs.livekit.io/server-sdk-js/enums/TrackSource.html
    
    await svc.mutePublishedTrack(
      roomName,
      participantIdentity,
      trackSource, // 1 for Camera, 2 for Microphone
      muted
    );

    return new NextResponse(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error muting track:', error);
    if (error instanceof Error) {
      return new NextResponse(error.message, { status: 500 });
    }
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
