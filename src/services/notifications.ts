import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

export const REMINDER_NOTIFICATION_ID = 10042;
export const REMINDER_CHANNEL_ID = 'slate-daily-reminder';

export interface ReminderSyncResult {
  status: 'scheduled' | 'disabled' | 'web' | 'denied';
}

export function isNativeNotificationSupported(): boolean {
  return Capacitor.isNativePlatform();
}

function parseTimeHHmm(timeHHmm: string): { hour: number; minute: number } {
  const [hStr, mStr] = timeHHmm.split(':');
  const hour = Math.min(23, Math.max(0, Number(hStr) || 21));
  const minute = Math.min(59, Math.max(0, Number(mStr) || 30));
  return { hour, minute };
}

export async function syncEveningReminder(
  enabled: boolean,
  timeHHmm: string
): Promise<ReminderSyncResult> {
  if (!Capacitor.isNativePlatform()) {
    return { status: 'web' };
  }

  try {
    await LocalNotifications.cancel({
      notifications: [{ id: REMINDER_NOTIFICATION_ID }],
    });
  } catch {
    // Proceed even if nothing was pending
  }

  if (!enabled) {
    return { status: 'disabled' };
  }

  try {
    const currentPerm = await LocalNotifications.checkPermissions();
    let displayState = currentPerm.display;

    if (displayState !== 'granted') {
      const requested = await LocalNotifications.requestPermissions();
      displayState = requested.display;
    }

    if (displayState !== 'granted') {
      return { status: 'denied' };
    }

    if (Capacitor.getPlatform() === 'android') {
      await LocalNotifications.createChannel({
        id: REMINDER_CHANNEL_ID,
        name: 'Daily Reminder',
        description: 'Evening check-in reminder for habits and tasks',
        importance: 3,
      });
    }

    const { hour, minute } = parseTimeHHmm(timeHHmm);

    await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_NOTIFICATION_ID,
          title: 'SLATE',
          body: 'SLATE · Check off your day',
          channelId: REMINDER_CHANNEL_ID,
          schedule: {
            on: { hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
        },
      ],
    });

    return { status: 'scheduled' };
  } catch {
    return { status: 'denied' };
  }
}
