'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import React, { Suspense, useState } from 'react';
import { encodePassphrase, generateRoomId, randomString } from '@/lib/client-utils';
import styles from '../styles/Home.module.css';

function Tabs(props: React.PropsWithChildren<{}>) {
  const searchParams = useSearchParams();
  const tabIndex = searchParams?.get('tab') === 'custom' ? 1 : 0;

  const router = useRouter();
  function onTabSelected(index: number) {
    const tab = index === 1 ? 'custom' : 'demo';
    router.push(`/?tab=${tab}`);
  }

  return (
    <div className={styles.tabContainer}>
      <div className={styles.tabSelect} role="tablist" aria-label="Meeting setup">
        {React.Children.map(props.children, (child, index) => {
          const isSelected = tabIndex === index;
          const tabId = `tab-${index}`;
          const panelId = `tabpanel-${index}`;
          if (isSelected) {
            return (
              <button
                className="lk-button"
                onClick={() => {
                  if (onTabSelected) {
                    onTabSelected(index);
                  }
                }}
                role="tab"
                id={tabId}
                aria-selected="true"
                aria-controls={panelId}
                tabIndex={0}
              >
                {/* @ts-ignore */}
                {child?.props.label}
              </button>
            );
          }
          return (
            <button
              className="lk-button"
              onClick={() => {
                if (onTabSelected) {
                  onTabSelected(index);
                }
              }}
              role="tab"
              id={tabId}
              aria-selected="false"
              aria-controls={panelId}
              tabIndex={-1}
            >
              {/* @ts-ignore */}
              {child?.props.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`tabpanel-${tabIndex}`}
        aria-labelledby={`tab-${tabIndex}`}
      >
        {/* @ts-ignore */}
        {props.children[tabIndex]}
      </div>
    </div>
  );
}

function DemoMeetingTab(props: { label: string }) {
  const router = useRouter();
  const [e2ee, setE2ee] = useState(false);
  const [sharedPassphrase, setSharedPassphrase] = useState(randomString(64));
  const startMeeting = () => {
    if (e2ee) {
      router.push(`/rooms/${generateRoomId()}#${encodePassphrase(sharedPassphrase)}`);
    } else {
      router.push(`/rooms/${generateRoomId()}`);
    }
  };
  return (
    <div className={styles.tabContent}>
      <p className={styles.description}>Start a new class or join an existing one.</p>
      <button className={`lk-button ${styles.startButton}`} onClick={startMeeting}>
        Start Class
      </button>
      <div className={styles.flexColumn}>
        <div className={styles.flexRow}>
          <input
            id="use-e2ee"
            type="checkbox"
            checked={e2ee}
            onChange={(ev) => setE2ee(ev.target.checked)}
          ></input>
          <label htmlFor="use-e2ee">Enable end-to-end encryption</label>
        </div>
        {e2ee && (
          <div className={styles.flexRow}>
            <label htmlFor="passphrase">Passphrase</label>
            <input
              id="passphrase"
              type="password"
              value={sharedPassphrase}
              onChange={(ev) => setSharedPassphrase(ev.target.value)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function CustomConnectionTab(props: { label: string }) {
  const router = useRouter();

  const [e2ee, setE2ee] = useState(false);
  const [sharedPassphrase, setSharedPassphrase] = useState(randomString(64));

  const onSubmit: React.FormEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    const formData = new FormData(event.target as HTMLFormElement);
    const serverUrl = formData.get('serverUrl');
    const token = formData.get('token');
    if (e2ee) {
      router.push(
        `/custom/?liveKitUrl=${serverUrl}&token=${token}#${encodePassphrase(sharedPassphrase)}`,
      );
    } else {
      router.push(`/custom/?liveKitUrl=${serverUrl}&token=${token}`);
    }
  };
  return (
    <form className={styles.tabContent} onSubmit={onSubmit}>
      <p className={styles.customDescription}>
        Connect LiveKit Meet with a custom server using LiveKit Cloud or LiveKit Server.
      </p>
      <input
        id="serverUrl"
        name="serverUrl"
        type="url"
        placeholder="LiveKit Server URL: wss://*.livekit.cloud"
        required
      />
      <textarea
        id="token"
        name="token"
        placeholder="Token"
        required
        rows={5}
        className={styles.textarea}
      />
      <div className={styles.flexColumn}>
        <div className={styles.flexRow}>
          <input
            id="use-e2ee"
            type="checkbox"
            checked={e2ee}
            onChange={(ev) => setE2ee(ev.target.checked)}
          ></input>
          <label htmlFor="use-e2ee">Enable end-to-end encryption</label>
        </div>
        {e2ee && (
          <div className={styles.flexRow}>
            <label htmlFor="passphrase">Passphrase</label>
            <input
              id="passphrase"
              type="password"
              value={sharedPassphrase}
              onChange={(ev) => setSharedPassphrase(ev.target.value)}
            />
          </div>
        )}
      </div>

      <hr className={styles.separator} />
      <button
        className={`lk-button ${styles.submitButton}`}
        type="submit"
      >
        Connect
      </button>
    </form>
  );
}

export default function Page() {
  return (
    <>
      <main className={styles.main} data-lk-theme="default">
        <div className="header">
          <Image
            src="/images/success-class-logo.svg"
            alt="Success Class"
            width={360}
            height={45}
            priority
          />
          <h2>
            Video conferencing for education, powered by{' '}
            <a href="https://eburon.ai" rel="noopener">
              Eburon
            </a>
            .
          </h2>
        </div>
        <Suspense fallback="Loading">
          <Tabs>
            <DemoMeetingTab label="Demo" />
            <CustomConnectionTab label="Custom" />
          </Tabs>
        </Suspense>
      </main>
      <footer data-lk-theme="default">
        Powered by{' '}
        <a href="https://eburon.ai" rel="noopener">
          Eburon
        </a>
        .
      </footer>
    </>
  );
}
