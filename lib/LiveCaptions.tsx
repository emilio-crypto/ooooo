'use client';

import React from 'react';
import { LocalAudioTrack, Room, Track } from 'livekit-client';
import styles from '@/styles/SuccessClass.module.css';

type LiveCaptionsProps = {
  room?: Room;
  enabled: boolean;
};

export function LiveCaptions({ room, enabled }: LiveCaptionsProps) {
  const [caption, setCaption] = React.useState('');
  const [lastUpdateAt, setLastUpdateAt] = React.useState<number | null>(null);
  const recorderRef = React.useRef<MediaRecorder | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const ownsStreamRef = React.useRef(false);
  const enabledRef = React.useRef(enabled);
  const inFlightRef = React.useRef(false);

  React.useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) {
      setCaption('');
      setLastUpdateAt(null);
    }
  }, [enabled]);

  React.useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;

    const startTranscription = async () => {
      if (typeof MediaRecorder === 'undefined') {
        console.warn('MediaRecorder is not supported in this browser.');
        return;
      }

      let stream: MediaStream | null = null;
      let ownsStream = false;

      const publication = room?.localParticipant.getTrackPublication(Track.Source.Microphone);
      const localTrack = publication?.track as LocalAudioTrack | undefined;
      const mediaStreamTrack = localTrack?.mediaStreamTrack;

      if (mediaStreamTrack) {
        stream = new MediaStream([mediaStreamTrack]);
      } else {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        ownsStream = true;
      }

      if (cancelled) {
        if (ownsStream) {
          stream.getTracks().forEach((track) => track.stop());
        }
        return;
      }

      ownsStreamRef.current = ownsStream;
      streamRef.current = stream;

      const preferredType = 'audio/webm;codecs=opus';
      const mimeType = MediaRecorder.isTypeSupported(preferredType)
        ? preferredType
        : 'audio/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;

      recorder.ondataavailable = async (event) => {
        if (!enabledRef.current || !event.data || event.data.size === 0) {
          return;
        }
        if (inFlightRef.current) {
          return;
        }
        inFlightRef.current = true;
        try {
          const buffer = await event.data.arrayBuffer();
          const response = await fetch('/api/transcription', {
            method: 'POST',
            headers: {
              'Content-Type': event.data.type || 'audio/webm',
            },
            body: buffer,
          });
          if (!response.ok) {
            inFlightRef.current = false;
            return;
          }
          const data = await response.json();
          const transcript = typeof data?.transcript === 'string' ? data.transcript.trim() : '';
          if (transcript) {
            setCaption(transcript);
            setLastUpdateAt(Date.now());
          }
        } catch (error) {
          console.error('Caption request failed:', error);
        } finally {
          inFlightRef.current = false;
        }
      };

      recorder.start(1500);
    };

    startTranscription().catch((error) => {
      console.error('Failed to start captions:', error);
    });

    return () => {
      cancelled = true;
      enabledRef.current = false;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      recorderRef.current = null;
      if (ownsStreamRef.current && streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      streamRef.current = null;
      ownsStreamRef.current = false;
    };
  }, [enabled, room]);

  React.useEffect(() => {
    if (!enabled || !lastUpdateAt) {
      return;
    }
    const timeout = window.setTimeout(() => {
      setCaption('');
    }, 4000);
    return () => window.clearTimeout(timeout);
  }, [enabled, lastUpdateAt]);

  if (!enabled) {
    return null;
  }

  return (
    <div className={styles.captionsOverlay} aria-live="polite">
      <div className={styles.captionsBar}>
        {caption || 'Listening...'}
      </div>
    </div>
  );
}
