'use client';

import React from 'react';
import { useParticipants, useLocalParticipant } from '@livekit/components-react';
import { Track } from 'livekit-client';
import styles from '../styles/SuccessClass.module.css';

// Icons
const MicIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
  </svg>
);

const MicOffIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
    <line x1="2" y1="2" x2="22" y2="22" />
    <path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2" />
    <path d="M5 10v2a7 7 0 0 0 12 5" />
    <path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" />
  </svg>
);

const CameraIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
    <path d="m22 8-6 4 6 4V8Z" />
    <rect x="2" y="6" width="14" height="12" rx="2" ry="2" />
  </svg>
);

const CameraOffIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
    <line x1="2" y1="2" x2="22" y2="22" />
    <path d="M10.66 6H14a2 2 0 0 1 2 2v2.34l1 1L22 8v8" />
    <path d="M16 16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2l10 10Z" />
  </svg>
);

const VolumeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
);

const VolumeOffIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="22" y1="9" x2="16" y2="15" />
    <line x1="16" y1="9" x2="22" y2="15" />
  </svg>
);

export function ParticipantsPanel({ alias = 'Trainor' }: { alias?: string }) {
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();
  
  // Track muted audio for remote participants (local mute)
  const [mutedParticipants, setMutedParticipants] = React.useState<Set<string>>(new Set());

  const toggleParticipantMute = (participantId: string) => {
    setMutedParticipants(prev => {
      const newSet = new Set(prev);
      if (newSet.has(participantId)) {
        newSet.delete(participantId);
      } else {
        newSet.add(participantId);
      }
      return newSet;
    });
  };

  // Apply mute to audio tracks
  React.useEffect(() => {
    participants.forEach(participant => {
      if (participant.identity !== localParticipant?.identity) {
        const audioTracks = participant.getTrackPublications();
        audioTracks.forEach(pub => {
          if (pub.source === Track.Source.Microphone && pub.track) {
            const isMuted = mutedParticipants.has(participant.identity);
            // Mute/unmute the audio element if available
            const audioElements = document.querySelectorAll(`audio[data-lk-source="${Track.Source.Microphone}"]`);
            audioElements.forEach(el => {
              if (el instanceof HTMLAudioElement) {
                el.muted = isMuted;
              }
            });
          }
        });
      }
    });
  }, [mutedParticipants, participants, localParticipant]);

  return (
    <div className={styles.sidebarPanel}>
      <div className={styles.sidebarHeader}>
        <h3>{alias} ({participants.length})</h3>
      </div>
      <div className={styles.participantsList}>
        {participants.map((participant) => {
          const isLocal = participant.identity === localParticipant?.identity;
          const isMicEnabled = participant.isMicrophoneEnabled;
          const isCameraEnabled = participant.isCameraEnabled;
          const isAudioMuted = mutedParticipants.has(participant.identity);
          
          return (
            <div key={participant.identity} className={styles.participantItem}>
              <div className={styles.participantAvatar}>
                {(participant.name || participant.identity).charAt(0).toUpperCase()}
              </div>
              <div className={styles.participantInfo}>
                <span className={styles.participantName}>
                  {participant.name || participant.identity}
                  {isLocal && <span className={styles.youBadge}> (You)</span>}
                </span>
              </div>
              <div className={styles.participantControls}>
                {/* Mute/Unmute audio (for remote participants) */}
                {!isLocal && (
                  <button
                    className={`${styles.participantControl} ${isAudioMuted ? styles.controlMuted : ''}`}
                    onClick={() => toggleParticipantMute(participant.identity)}
                    title={isAudioMuted ? 'Unmute audio' : 'Mute audio'}
                  >
                    {isAudioMuted ? <VolumeOffIcon /> : <VolumeIcon />}
                  </button>
                )}
                {/* Status indicators */}
                <span className={isMicEnabled ? styles.statusOn : styles.statusOff}>
                  {isMicEnabled ? <MicIcon /> : <MicOffIcon />}
                </span>
                <span className={isCameraEnabled ? styles.statusOn : styles.statusOff}>
                  {isCameraEnabled ? <CameraIcon /> : <CameraOffIcon />}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
