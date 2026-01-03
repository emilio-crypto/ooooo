import React from 'react';
import {
  MediaDeviceMenu,
  TrackReference,
  TrackToggle,
  useLocalParticipant,
  VideoTrack,
} from '@livekit/components-react';
import { BackgroundBlur, VirtualBackground } from '@livekit/track-processors';
import { isLocalTrack, LocalTrackPublication, Track } from 'livekit-client';

import roomStyles from '@/styles/SuccessClass.module.css';

// ...

          <button
            onClick={() => selectBackground('none')}
            className={`lk-button ${roomStyles.effectButton} ${
              backgroundType === 'none' ? roomStyles.effectButtonActive : ''
            }`}
            aria-pressed={backgroundType === 'none'}
          >
            None
          </button>

          <button
            onClick={() => selectBackground('blur')}
            className={`lk-button ${roomStyles.blurButton} ${
              backgroundType === 'blur' ? roomStyles.effectButtonActive : ''
            }`}
            aria-pressed={backgroundType === 'blur'}
          >
            <div className={roomStyles.blurOverlay} />
            <span className={roomStyles.effectLabel}>Blur</span>
          </button>

          {BACKGROUND_IMAGES.map((image) => (
            <button
              key={image.path.src}
              onClick={() => selectBackground('image', image.path.src)}
              className={`lk-button ${roomStyles.imageButton} ${
                backgroundType === 'image' && virtualBackgroundImagePath === image.path.src
                  ? roomStyles.effectButtonActive
                  : roomStyles.effectButton
              }`}
              aria-pressed={
                backgroundType === 'image' && virtualBackgroundImagePath === image.path.src
              }
              style={{
                backgroundImage: `url(${image.path.src})`,
              }}
            >
              <span className={roomStyles.effectLabel}>{image.name}</span>
            </button>
          ))}
