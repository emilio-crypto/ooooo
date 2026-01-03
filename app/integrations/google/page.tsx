'use client';

import Link from 'next/link';
import styles from '@/styles/Integrations.module.css';

export default function GoogleIntegrationPage() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <span className={styles.badge}>Google Services</span>
        <h1 className={styles.title}>Connected</h1>
        <p className={styles.subtitle}>
          You are signed in with Google through Supabase. You can close this tab or return to the meeting.
        </p>
        <div className={styles.actions}>
          <Link className={styles.button} href="/">
            Go to home
          </Link>
        </div>
        <p className={styles.note}>
          If this opened in a new tab, switch back to your meeting window.
        </p>
      </div>
    </main>
  );
}
