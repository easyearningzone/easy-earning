// Admin real-time phone notification, chime sound, and vibration helper

import { DEFAULT_LOGO_URL } from './initialData';

const KEY_SOUND_ENABLED = 'mahim_admin_sound_enabled';
const KEY_ALERTS_ENABLED = 'mahim_admin_alerts_enabled';

function getCurrentLogoUrl(): string {
  try {
    const raw = localStorage.getItem('easy_earning_bd_settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.logo_url) return parsed.logo_url;
    }
  } catch {}
  return DEFAULT_LOGO_URL;
}

let audioCtx: AudioContext | null = null;
let swRegistration: ServiceWorkerRegistration | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export async function registerAdminServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    swRegistration = await navigator.serviceWorker.register('/service-worker.js');
    return swRegistration;
  } catch (err) {
    console.warn('Service worker registration skipped:', err);
    return null;
  }
}

export function isAdminSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const val = localStorage.getItem(KEY_SOUND_ENABLED);
  return val === null ? true : val === 'true';
}

export function setAdminSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY_SOUND_ENABLED, enabled ? 'true' : 'false');
}

export function isAdminAlertsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  const val = localStorage.getItem(KEY_ALERTS_ENABLED);
  return val === 'true';
}

export function setAdminAlertsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY_ALERTS_ENABLED, enabled ? 'true' : 'false');
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestAdminNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  // Unlock Web Audio on user gesture so sound rings immediately later
  getAudioContext();
  await registerAdminServiceWorker();

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    if (result === 'granted') {
      setAdminAlertsEnabled(true);
    }
    return result;
  } catch {
    return Notification.permission;
  }
}

export function playNotificationChime(): void {
  if (!isAdminSoundEnabled()) return;

  // Trigger phone vibration if supported
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([220, 100, 220, 100, 300]);
    }
  } catch {}

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const tones = [
      { freq: 880, start: 0, duration: 0.14 },
      { freq: 1174.66, start: 0.16, duration: 0.18 },
      { freq: 1567.98, start: 0.36, duration: 0.28 },
    ];

    tones.forEach((tone) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tone.freq, now + tone.start);

      gain.gain.setValueAtTime(0.001, now + tone.start);
      gain.gain.exponentialRampToValueAtTime(0.28, now + tone.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + tone.start + tone.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + tone.start);
      osc.stop(now + tone.start + tone.duration + 0.02);
    });
  } catch {
    // Ignore audio policy errors when tab has not been interacted with yet
  }
}

export async function triggerAdminAlert(
  title: string,
  body: string,
  targetUrl = '/admin/dashboard.html'
): Promise<void> {
  // Always play chime + vibrate (when sound toggle is on)
  playNotificationChime();

  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const currentLogo = getCurrentLogoUrl();
  const options: NotificationOptions = {
    body,
    icon: currentLogo,
    badge: currentLogo,
    tag: 'mahim-admin-' + Date.now(),
    data: { url: targetUrl },
  };

  try {
    const reg = swRegistration || (await navigator.serviceWorker?.ready?.catch(() => null));
    if (reg && 'showNotification' in reg) {
      await reg.showNotification(title, options);
      return;
    }
  } catch {
    // Fallback to Notification constructor below
  }

  try {
    const n = new Notification(title, options);
    n.onclick = () => {
      window.focus();
      if (targetUrl) window.location.href = targetUrl;
      n.close();
    };
  } catch {
    // Some mobile browsers disallow `new Notification` outside Service Worker
  }
}
