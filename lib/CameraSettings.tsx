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

const Desk = { src: '/background-images/samantha-gades-BlIhVfXbi9s-unsplash.jpg' };
const Nature = { src: '/background-images/ali-kazal-tbw_KQE3Cbg-unsplash.jpg' };

// Background image paths
const BACKGROUND_IMAGES = [
  { name: 'Desk', path: Desk },
  { name: 'Nature', path: Nature },
];

// Background options
type BackgroundType = 'none' | 'blur' | 'image';

export function CameraSettings() {
  const { cameraTrack, localParticipant } = useLocalParticipant();
  const [backgroundType, setBackgroundType] = React.useState<BackgroundType>(
    (cameraTrack as LocalTrackPublication)?.track?.getProcessor()?.name === 'background-blur'
      ? 'blur'
      : (cameraTrack as LocalTrackPublication)?.track?.getProcessor()?.name === 'virtual-background'
        ? 'image'
        : 'none',
  );

  const [virtualBackgroundImagePath, setVirtualBackgroundImagePath] = React.useState<string | null>(
    null,
  );

  const camTrackRef: TrackReference | undefined = React.useMemo(() => {
    return cameraTrack
      ? { participant: localParticipant, publication: cameraTrack, source: Track.Source.Camera }
      : undefined;
  }, [localParticipant, cameraTrack]);

  const selectBackground = (type: BackgroundType, imagePath?: string) => {
    setBackgroundType(type);
    if (type === 'image' && imagePath) {
      setVirtualBackgroundImagePath(imagePath);
    } else if (type !== 'image') {
      setVirtualBackgroundImagePath(null);
    }
  };

  React.useEffect(() => {
    if (isLocalTrack(cameraTrack?.track)) {
      if (backgroundType === 'blur') {
        cameraTrack.track?.setProcessor(BackgroundBlur());
      } else if (backgroundType === 'image' && virtualBackgroundImagePath) {
        cameraTrack.track?.setProcessor(VirtualBackground(virtualBackgroundImagePath));
      } else {
        cameraTrack.track?.stopProcessor();
      }
    }
  }, [cameraTrack, backgroundType, virtualBackgroundImagePath]);

  return (
    <div className={roomStyles.settingsContainer}>
      {camTrackRef && (
        <VideoTrack
          className={roomStyles.videoPreview}
          trackRef={camTrackRef}
        />
      )}

      <section className="lk-button-group">
        <TrackToggle source={Track.Source.Camera}>Camera</TrackToggle>
        <div className="lk-button-group-menu">
          <MediaDeviceMenu kind="videoinput" />
        </div>
      </section>

      <div className={roomStyles.effectsSection}>
        <div className={roomStyles.effectsTitle}>Background Effects</div>
        <div className={roomStyles.effectsList}>
          <button
            onClick={() => selectBackground('none')}
            className={`lk-button ${roomStyles.effectButton} ${
              backgroundType === 'none' ? roomStyles.effectButtonActive : ''
            }`}
            aria-pressed={backgroundType === 'none' ? 'true' : 'false'}
          >
            None
          </button>

          <button
            onClick={() => selectBackground('blur')}
            className={`lk-button ${roomStyles.blurButton} ${
              backgroundType === 'blur' ? roomStyles.effectButtonActive : ''
            }`}
            aria-pressed={backgroundType === 'blur' ? 'true' : 'false'}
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
                  ? 'true'
                  : 'false'
              }
              style={{
                backgroundImage: `url(${image.path.src})`,
              }}
            >
              <span className={roomStyles.effectLabel}>{image.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
