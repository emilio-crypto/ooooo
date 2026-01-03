'use client';

import React from 'react';
import { useParticipants, useLocalParticipant } from '@livekit/components-react';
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

export function ParticipantsPanel({ alias = 'Trainor' }: { alias?: string }) {
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();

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
              <div className={styles.participantStatus}>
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
