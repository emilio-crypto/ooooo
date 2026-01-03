'use client';

import React from 'react';
import { Chat } from '@livekit/components-react';
import { formatChatMessageLinks } from '@livekit/components-react';
import styles from '../styles/SuccessClass.module.css';

export function ChatPanel() {
  return (
    <div className={styles.sidebarPanel}>
      <div className={styles.sidebarHeader}>
        <h3>Chat</h3>
      </div>
      <div className={styles.chatWrapper}>
        <Chat messageFormatter={formatChatMessageLinks} />
      </div>
    </div>
  );
}
