'use client';

import React from 'react';
import { LocalAudioTrack, Room, RoomEvent, Track } from 'livekit-client';
import styles from '@/styles/SuccessClass.module.css';

type LiveCaptionsProps = {
  room?: Room;
  enabled: boolean;
  engine: 'deepgram' | 'webspeech';
  language: string;
  audioSource: 'auto' | 'microphone' | 'screen';
};

// Global type declaration for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export function LiveCaptions({ room, enabled, engine, language, audioSource }: LiveCaptionsProps) {
  const [caption, setCaption] = React.useState('');
  const [lastUpdateAt, setLastUpdateAt] = React.useState<number | null>(null);
  const [audioSourceVersion, setAudioSourceVersion] = React.useState(0);
  
  // Refs for managing state without re-renders during callbacks
  const recorderRef = React.useRef<MediaRecorder | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const recognitionRef = React.useRef<any>(null);
  const audioContextRef = React.useRef<AudioContext | null>(null);
  
  const ownsStreamRef = React.useRef(false);
  const enabledRef = React.useRef(enabled);
  const engineRef = React.useRef(engine);
  const audioSourceRef = React.useRef(audioSource);
  const inFlightRef = React.useRef(false);
  const isSpeakingRef = React.useRef(false);

  // Sync refs
  React.useEffect(() => {
    enabledRef.current = enabled;
    engineRef.current = engine;
    audioSourceRef.current = audioSource;
    if (!enabled) {
      setCaption('');
      setLastUpdateAt(null);
    }
  }, [enabled, engine, audioSource]);

  React.useEffect(() => {
    if (!room || !enabled) {
      return;
    }

    const handleLocalTrackChange = (publication: any) => {
      const source = publication?.source;
      if (source === Track.Source.Microphone || source === Track.Source.ScreenShareAudio) {
        setAudioSourceVersion((prev) => prev + 1);
      }
    };

    room.on(RoomEvent.LocalTrackPublished, handleLocalTrackChange);
    room.on(RoomEvent.LocalTrackUnpublished, handleLocalTrackChange);

    return () => {
      room.off(RoomEvent.LocalTrackPublished, handleLocalTrackChange);
      room.off(RoomEvent.LocalTrackUnpublished, handleLocalTrackChange);
    };
  }, [room, enabled]);

  // VAD & Stream Setup Helper
  const setupStreamAndVAD = async (): Promise<MediaStream | null> => {
    let stream: MediaStream | null = null;
    let ownsStream = false;

    const micPublication = room?.localParticipant.getTrackPublication(Track.Source.Microphone);
    const screenPublication = room?.localParticipant.getTrackPublication(Track.Source.ScreenShareAudio);
    const micTrack = micPublication?.track as LocalAudioTrack | undefined;
    const screenTrack = screenPublication?.track as LocalAudioTrack | undefined;

    const shouldUseScreen =
      audioSourceRef.current === 'screen' ||
      (audioSourceRef.current === 'auto' && !!screenTrack?.mediaStreamTrack);

    if (shouldUseScreen) {
      const mediaStreamTrack = screenTrack?.mediaStreamTrack;
      if (mediaStreamTrack) {
        stream = new MediaStream([mediaStreamTrack]);
      } else {
        setCaption('Share a tab with audio to start captions.');
        setLastUpdateAt(Date.now());
        return null;
      }
    } else {
      const mediaStreamTrack = micTrack?.mediaStreamTrack;
      if (mediaStreamTrack) {
        stream = new MediaStream([mediaStreamTrack]);
      } else {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          ownsStream = true;
        } catch (err) {
          console.warn('Could not get user media', err);
          return null;
        }
      }
    }

    ownsStreamRef.current = ownsStream;
    streamRef.current = stream;

    // Setup VAD using AudioContext
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx && stream) {
        const audioContext = new AudioCtx();
        audioContextRef.current = audioContext;
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        // VAD Loop
        const checkVolume = () => {
          if (!enabledRef.current || !streamRef.current) return;
          
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for(let i = 0; i < bufferLength; i++) {
            sum += dataArray[i];
          }
          const average = sum / bufferLength;
          // Threshold for speech detection (approximate)
          const isSpeaking = average > 10; 
          
          // Simple hysteresis or immediate update
          if (isSpeaking) {
             isSpeakingRef.current = true;
             // Reset speaking flag after silence? Handled by consumer checking the flag
             // Actually, we want "was speaking recently" for chunk sending
             setTimeout(() => { isSpeakingRef.current = false; }, 1500); 
          }

          requestAnimationFrame(checkVolume);
        };
        checkVolume();
      }
    } catch (e) {
      console.error('VAD setup failed', e);
    }

    return stream;
  };

  // Deepgram Effect
  React.useEffect(() => {
    if (!enabled || engine !== 'deepgram') {
      return;
    }

    let cancelled = false;

    const startDeepgram = async () => {
      const stream = await setupStreamAndVAD();
      if (!stream || cancelled) return;

      const preferredType = 'audio/webm;codecs=opus';
      const mimeType = MediaRecorder.isTypeSupported(preferredType) ? preferredType : 'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;

      recorder.ondataavailable = async (event) => {
        if (!enabledRef.current || engineRef.current !== 'deepgram' || !event.data || event.data.size === 0) return;
        if (inFlightRef.current) return;

        // VAD Check: Only send if speech detected recently
        if (!isSpeakingRef.current) return;

        inFlightRef.current = true;
        try {
          const buffer = await event.data.arrayBuffer();
          // construct query params
          let url = '/api/transcription';
          if (language && language !== 'auto') {
             url += `?language=${language}`;
          }

          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': event.data.type || 'audio/webm' },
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
          console.error('Data send failed', error);
        } finally {
          inFlightRef.current = false;
        }
      };

      recorder.start(1000); // 1s chunks
    };

    startDeepgram();

    return () => {
      cancelled = true;
      if (recorderRef.current?.state !== 'inactive') recorderRef.current?.stop();
      recorderRef.current = null;
      if (ownsStreamRef.current && streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      streamRef.current = null;
    };
  }, [enabled, engine, language, room, audioSource, audioSourceVersion]);

  // Web Speech API Effect
  React.useEffect(() => {
    if (!enabled || engine !== 'webspeech') {
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn('Web Speech API not supported');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language === 'auto' ? navigator.language : language; // Default to browser lang if auto
    recognitionRef.current = recognition;

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      
      const text = finalTranscript || interimTranscript;
      if (text) {
        setCaption(text);
        setLastUpdateAt(Date.now());
      }
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition error', event.error);
    };

    recognition.start();

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [enabled, engine, language]);

  // Cleanup timeout
  React.useEffect(() => {
    if (!enabled || !lastUpdateAt) return;
    const timeout = window.setTimeout(() => setCaption(''), 4000);
    return () => window.clearTimeout(timeout);
  }, [enabled, lastUpdateAt]);

  if (!enabled) return null;

  return (
    <div className={styles.captionsOverlay} aria-live="polite">
      <div className={styles.captionsBar}>
        {caption || (engine === 'deepgram' && !isSpeakingRef.current ? 'Listening (Silence)...' : 'Listening...')}
      </div>
    </div>
  );
}
